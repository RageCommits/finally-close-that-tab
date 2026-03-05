/**
 * Service Worker - Event Orchestration
 * Main background script for the extension
 */

import { atomicUpdateTab, removeActiveTab, getActiveTabs, getSettings, saveSettings, getArchiveById, removeFromArchive } from '../utils/storage.js';
import { classifyIntent } from '../utils/intent.js';
import {
  startDwellTracking,
  pauseDwellTracking,
  resumeDwellTracking,
  stopDwellTracking,
  getDwellState
} from '../utils/dwell.js';
import { reconcileTabs } from './reconciliation.js';
import { runAgingCycle } from './aging-engine.js';
import { sendWeeklyDigest } from './digest.js';
import { reclassifyAllTabs, reclassifyArchivedTabs } from './reclassify.js';

// Extension lifecycle

/**
 * Initialize extension on install
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('[ServiceWorker] Extension installed:', details.reason);

  if (details.reason === 'install') {
    // First install - create active tab records for all existing tabs
    await initializeExistingTabs();
  } else if (details.reason === 'update') {
    // Update - reconcile tabs
    await reconcileTabs();
  }

  // Clean up invalid settings
  await cleanupSettings();

  // Set up alarms
  await setupAlarms();
});

/**
 * Initialize on browser startup
 */
chrome.runtime.onStartup.addListener(async () => {
  console.log('[ServiceWorker] Browser started');
  await reconcileTabs();
  await cleanupSettings();
  await setupAlarms();
});

/**
 * Setup recurring alarms
 */
async function setupAlarms() {
  const settings = await getSettings();

  // Aging cycle alarm (every N hours)
  chrome.alarms.create('agingCycle', {
    periodInMinutes: settings.agingCycleHours * 60
  });

  // Weekly digest alarm
  if (settings.weeklyDigestEnabled) {
    await scheduleWeeklyDigest();
  }

  console.log('[ServiceWorker] Alarms configured');
}

/**
 * Clean up invalid settings and tab data
 */
async function cleanupSettings() {
  const settings = await getSettings();
  let settingsUpdated = false;

  // Fix invalid retention values
  const validRetentionValues = [0, 30, 60, 90, 180, 365];
  if (!validRetentionValues.includes(settings.archiveRetentionDays)) {
    console.log('[ServiceWorker] Resetting invalid retention:', settings.archiveRetentionDays, '→ 90');
    settings.archiveRetentionDays = 90;
    settingsUpdated = true;
  }

  if (settingsUpdated) {
    await saveSettings(settings);
    console.log('[ServiceWorker] Settings cleaned up');
  }

  // Fix invalid tab timestamps and dwell times
  const activeTabs = await getActiveTabs();
  let tabsFixed = 0;
  const now = Date.now();

  for (const [tabId, metadata] of Object.entries(activeTabs)) {
    let fixed = false;

    if (!metadata.openedAt || isNaN(metadata.openedAt)) {
      activeTabs[tabId].openedAt = now;
      fixed = true;
    }

    if (!metadata.dwellMs || isNaN(metadata.dwellMs) || metadata.dwellMs < 0) {
      activeTabs[tabId].dwellMs = 0;
      fixed = true;
    }

    if (fixed) {
      tabsFixed++;
    }
  }

  if (tabsFixed > 0) {
    await chrome.storage.local.set({ activeTabs });
    console.log('[ServiceWorker] Fixed', tabsFixed, 'tabs with invalid data');
  }
}

/**
 * Schedule weekly digest based on user settings
 */
async function scheduleWeeklyDigest() {
  const settings = await getSettings();
  const now = new Date();

  // Calculate next occurrence of the target day/hour
  let targetDate = new Date();
  targetDate.setHours(settings.weeklyDigestHour, 0, 0, 0);

  const currentDay = now.getDay();
  const daysUntilTarget = (settings.weeklyDigestDay - currentDay + 7) % 7;

  if (daysUntilTarget === 0 && now.getHours() >= settings.weeklyDigestHour) {
    // Target is next week
    targetDate.setDate(targetDate.getDate() + 7);
  } else {
    targetDate.setDate(targetDate.getDate() + daysUntilTarget);
  }

  const delayInMinutes = Math.floor((targetDate - now) / 60000);

  chrome.alarms.create('weeklyDigest', {
    when: targetDate.getTime(),
    periodInMinutes: 7 * 24 * 60 // Weekly
  });

  console.log('[ServiceWorker] Weekly digest scheduled for:', targetDate);
}

/**
 * Initialize tracking for all existing tabs
 */
async function initializeExistingTabs() {
  console.log('[ServiceWorker] Initializing existing tabs');
  const tabs = await chrome.tabs.query({});

  for (const tab of tabs) {
    await createTabRecord(tab);
  }

  console.log('[ServiceWorker] Initialized', tabs.length, 'tabs');
}

/**
 * Create a new tab record
 */
async function createTabRecord(tab) {
  const now = Date.now();

  await atomicUpdateTab(tab.id, () => ({
    tabId: tab.id,
    url: tab.url || '',
    title: tab.title || 'Untitled',
    openedAt: now,
    dwellMs: 0,
    lastActiveAt: tab.active ? now : null,
    intentCategory: classifyIntent(tab.url),
    windowId: tab.windowId
  }));

  console.log('[ServiceWorker] Created tab record:', tab.id, tab.url);
}

// Tab event handlers

/**
 * Handle new tab creation
 */
chrome.tabs.onCreated.addListener(async (tab) => {
  console.log('[ServiceWorker] Tab created:', tab.id);
  await createTabRecord(tab);
});

/**
 * Handle tab updates (URL changes, etc.)
 */
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only update when URL changes or loading completes
  if (changeInfo.url || changeInfo.status === 'complete') {
    console.log('[ServiceWorker] Tab updated:', tabId, changeInfo);

    await atomicUpdateTab(tabId, (existing) => ({
      ...existing,
      url: tab.url || existing.url,
      title: tab.title || existing.title,
      intentCategory: changeInfo.url ? classifyIntent(tab.url) : existing.intentCategory
    }));
  }
});

/**
 * Handle tab activation (user switches to a tab)
 */
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  console.log('[ServiceWorker] Tab activated:', activeInfo.tabId);

  // Save dwell time for previously active tab
  const dwellState = await getDwellState();
  if (dwellState.activeTabId && dwellState.activeTabId !== activeInfo.tabId) {
    const elapsed = await pauseDwellTracking();

    if (elapsed > 0) {
      await atomicUpdateTab(dwellState.activeTabId, (tab) => ({
        ...tab,
        dwellMs: (tab.dwellMs || 0) + elapsed
      }));
    }
  }

  // Start tracking new active tab
  await startDwellTracking(activeInfo.tabId, activeInfo.windowId);

  // Update lastActiveAt
  await atomicUpdateTab(activeInfo.tabId, (tab) => ({
    ...tab,
    lastActiveAt: Date.now()
  }));
});

/**
 * Handle tab removal (user closes a tab)
 */
chrome.tabs.onRemoved.addListener(async (tabId, removeInfo) => {
  console.log('[ServiceWorker] Tab removed:', tabId);

  // Save any accumulated dwell time
  const dwellState = await getDwellState();
  if (dwellState.activeTabId === tabId) {
    const { elapsed } = await stopDwellTracking();

    if (elapsed > 0) {
      await atomicUpdateTab(tabId, (tab) => ({
        ...tab,
        dwellMs: (tab.dwellMs || 0) + elapsed
      }));
    }
  }

  // Remove from active tracking
  await removeActiveTab(tabId);
});

// Window event handlers

/**
 * Handle window focus changes
 */
chrome.windows.onFocusChanged.addListener(async (windowId) => {
  console.log('[ServiceWorker] Window focus changed:', windowId);

  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    // Chrome lost focus - pause tracking and save accumulated time
    const dwellState = await getDwellState();
    if (dwellState.activeTabId && dwellState.startTime) {
      const elapsed = await pauseDwellTracking();

      if (elapsed > 0) {
        await atomicUpdateTab(dwellState.activeTabId, (tab) => ({
          ...tab,
          dwellMs: (tab.dwellMs || 0) + elapsed
        }));
      }
    }
  } else {
    // Chrome gained focus - resume tracking
    const [activeTab] = await chrome.tabs.query({ active: true, windowId: windowId });

    if (activeTab) {
      await resumeDwellTracking(activeTab.id, windowId);
    }
  }
});

// Alarm handlers

/**
 * Handle alarm triggers
 */
chrome.alarms.onAlarm.addListener(async (alarm) => {
  console.log('[ServiceWorker] Alarm triggered:', alarm.name);

  if (alarm.name === 'agingCycle') {
    await runAgingCycle();
  } else if (alarm.name === 'weeklyDigest') {
    await sendWeeklyDigest();
  }
});

// Message handlers (for popup and archive page)

/**
 * Handle messages from popup and archive page
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[ServiceWorker] Message received:', message);

  if (message.type === 'getStats') {
    handleGetStats().then(sendResponse);
    return true; // Async response
  } else if (message.type === 'runAgingCycle') {
    runAgingCycle().then(() => sendResponse({ success: true }));
    return true;
  } else if (message.type === 'restoreTabs') {
    handleRestoreTabs(message.archiveIds).then(sendResponse);
    return true;
  } else if (message.type === 'settingsUpdated') {
    setupAlarms().then(() => sendResponse({ success: true }));
    return true;
  } else if (message.type === 'reclassifyTabs') {
    reclassifyAllTabs().then(sendResponse);
    return true;
  } else if (message.type === 'reclassifyArchive') {
    reclassifyArchivedTabs().then(sendResponse);
    return true;
  }
});

/**
 * Get current stats for popup
 */
async function handleGetStats() {
  const activeTabs = await getActiveTabs();
  const activeCount = Object.keys(activeTabs).length;

  // Calculate average dwell time
  let totalDwell = 0;
  let tabsWithDwell = 0;

  for (const tab of Object.values(activeTabs)) {
    if (tab.dwellMs > 0) {
      totalDwell += tab.dwellMs;
      tabsWithDwell++;
    }
  }

  const avgDwell = tabsWithDwell > 0 ? totalDwell / tabsWithDwell : 0;

  return {
    activeTabCount: activeCount,
    averageDwell: avgDwell
  };
}

/**
 * Restore tabs from archive (batched to prevent system hang)
 */
async function handleRestoreTabs(archiveIds) {
  const archiveById = await getArchiveById();
  const settings = await getSettings();

  // Get all current windows to check if original window still exists
  let windowIds = new Set();
  if (settings.restoreToOriginalWindow) {
    const windows = await chrome.windows.getAll();
    windowIds = new Set(windows.map(w => w.id));
  }

  // Batch restore: 5 tabs at a time with 200ms delay
  const BATCH_SIZE = 5;
  const BATCH_DELAY = 200;

  for (let i = 0; i < archiveIds.length; i += BATCH_SIZE) {
    const batch = archiveIds.slice(i, i + BATCH_SIZE);

    for (const archiveId of batch) {
      const record = archiveById[archiveId];
      if (record) {
        try {
          const targetWindowId = settings.restoreToOriginalWindow && windowIds.has(record.windowId)
            ? record.windowId
            : undefined;

          await chrome.tabs.create({
            url: record.url,
            active: false,
            windowId: targetWindowId
          });

          console.log('[ServiceWorker] Restored tab:', record.url);
        } catch (err) {
          console.error('[ServiceWorker] Failed to restore tab:', record.url, err);
        }
      }
    }

    // Delay between batches (except after last batch)
    if (i + BATCH_SIZE < archiveIds.length) {
      await new Promise(resolve => setTimeout(resolve, BATCH_DELAY));
    }
  }

  // Remove from archive
  await removeFromArchive(archiveIds);

  return { success: true, restored: archiveIds.length };
}

console.log('[ServiceWorker] Loaded');

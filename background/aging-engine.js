/**
 * Aging Engine - Core Archival Logic
 * Automatically archive idle tabs based on aging threshold
 */

/**
 * Convert threshold value to milliseconds based on unit
 */
function convertToMilliseconds(value, unit) {
  const conversions = {
    minutes: value * 60 * 1000,
    hours: value * 60 * 60 * 1000,
    days: value * 24 * 60 * 60 * 1000
  };
  return conversions[unit] || conversions.days;
}

import {
  getActiveTabs,
  saveActiveTabs,
  appendToArchive,
  getArchiveById,
  getArchiveIndex,
  removeFromArchive,
  generateArchiveId,
  getSettings,
  updateWeeklyStats,
  getWeekKey
} from '../utils/storage.js';
import { getSessionKey } from '../utils/session.js';
import { batchCheckSafety, filterSafeTabs } from '../utils/safety.js';

// Maximum tabs to archive per cycle
const MAX_ARCHIVE_PER_CYCLE = 50;

// Dwell threshold for "came back to" classification (10 seconds)
const CAME_BACK_TO_THRESHOLD_MS = 10000;

/**
 * Run the aging cycle
 * 1. Query activeTabs older than threshold
 * 2. Fetch current tab states from chrome.tabs.query()
 * 3. Apply safety rules in parallel
 * 4. Cap at 50 tabs per cycle
 * 5. Sort into buckets: dwellMs >= 10000 → "cameBackTo", else "forgotten"
 * 6. Archive batch: create records, close tabs, update stats
 * 7. Check for duplicate URLs in archive - keep only one entry per URL
 */
export async function runAgingCycle() {
  console.log('[AgingEngine] Starting aging cycle');

  try {
    const settings = await getSettings();

    // Step 0: Clean up old archived tabs (if enabled)
    await cleanupOldArchivedTabs(settings);

    // Convert aging threshold to milliseconds based on unit
    const agingThresholdMs = convertToMilliseconds(
      settings.agingThresholdValue,
      settings.agingThresholdUnit
    );
    const now = Date.now();

    // Step 1: Find tabs older than threshold
    const activeTabs = await getActiveTabs();
    const candidates = Object.entries(activeTabs)
      .filter(([_, metadata]) => {
        const age = now - metadata.openedAt;
        return age >= agingThresholdMs;
      })
      .map(([tabId, metadata]) => ({
        tabId: parseInt(tabId),
        metadata
      }));

    console.log('[AgingEngine] Found', candidates.length, 'tabs older than', settings.agingThresholdDays, 'days');

    if (candidates.length === 0) {
      console.log('[AgingEngine] No tabs to archive');
      return { archived: 0, skipped: 0 };
    }

    // Step 2: Fetch current tab states
    const runtimeTabs = await chrome.tabs.query({});
    const runtimeTabsById = {};
    for (const tab of runtimeTabs) {
      runtimeTabsById[tab.id] = tab;
    }

    // Filter candidates to only those that still exist
    const existingCandidates = candidates.filter(c => runtimeTabsById[c.tabId]);

    console.log('[AgingEngine] Of those,', existingCandidates.length, 'still exist in browser');

    if (existingCandidates.length === 0) {
      console.log('[AgingEngine] No existing tabs to archive');
      return { archived: 0, skipped: 0 };
    }

    // Step 3: Apply safety rules
    const metadataMap = {};
    for (const { tabId, metadata } of existingCandidates) {
      metadataMap[tabId] = metadata;
    }

    const tabs = existingCandidates.map(c => runtimeTabsById[c.tabId]);
    const safetyResults = await batchCheckSafety(tabs, metadataMap, agingThresholdMs);
    const safeCandidates = filterSafeTabs(safetyResults);

    const skippedCount = existingCandidates.length - safeCandidates.length;
    console.log('[AgingEngine] After safety checks:', safeCandidates.length, 'safe to archive,', skippedCount, 'skipped');

    if (safeCandidates.length === 0) {
      console.log('[AgingEngine] No safe tabs to archive');
      return { archived: 0, skipped: skippedCount };
    }

    // Step 4: Cap at max per cycle
    const toArchive = safeCandidates.slice(0, MAX_ARCHIVE_PER_CYCLE);

    if (toArchive.length < safeCandidates.length) {
      console.log('[AgingEngine] Capping at', MAX_ARCHIVE_PER_CYCLE, 'tabs for this cycle');
    }

    // Step 5-7: Archive tabs
    const result = await archiveTabs(toArchive);

    console.log('[AgingEngine] Aging cycle complete. Archived:', result.archived);

    return {
      archived: result.archived,
      skipped: skippedCount + (safeCandidates.length - toArchive.length)
    };
  } catch (error) {
    console.error('[AgingEngine] Error during aging cycle:', error);
    return { archived: 0, skipped: 0, error: error.message };
  }
}

/**
 * Archive a batch of tabs
 * Handles duplicate URL detection and stats updates
 */
async function archiveTabs(candidates) {
  const archived = [];
  const activeTabs = await getActiveTabs();
  const archiveById = await getArchiveById();

  // Track URLs already in archive to prevent duplicates
  const archivedUrls = new Set(
    Object.values(archiveById).map(record => record.url)
  );

  const now = Date.now();
  const weekKey = getWeekKey(now);
  const sessionKey = getSessionKey(now);

  let cameBackToCount = 0;
  let forgottenCount = 0;

  for (const { tab, metadata } of candidates) {
    try {
      // Skip if this URL already exists in archive
      if (archivedUrls.has(metadata.url)) {
        console.log('[AgingEngine] Skipping duplicate URL:', metadata.url);
        // Still close the tab, just don't create duplicate archive entry
        await chrome.tabs.remove(tab.id);
        delete activeTabs[tab.id];
        continue;
      }

      // Determine bucket
      const bucket = metadata.dwellMs >= CAME_BACK_TO_THRESHOLD_MS ? 'cameBackTo' : 'forgotten';

      // Create archive record
      const archiveRecord = {
        archiveId: generateArchiveId({ ...metadata, archivedAt: now }),
        url: metadata.url,
        title: metadata.title,
        openedAt: metadata.openedAt,
        archivedAt: now,
        dwellMs: metadata.dwellMs,
        bucket: bucket,
        intentCategory: metadata.intentCategory,
        sessionGroup: sessionKey,
        windowId: tab.windowId // Store original window ID for restoration
      };

      // Archive it
      await appendToArchive(archiveRecord);

      // Try to close the tab (may fail if already closed)
      try {
        await chrome.tabs.remove(tab.id);
        console.log('[AgingEngine] Closed tab:', tab.id);
      } catch (closeErr) {
        console.warn('[AgingEngine] Tab already closed:', tab.id, closeErr.message);
        // Continue anyway - tab is gone either way
      }

      // Remove from active tabs (even if close failed)
      delete activeTabs[tab.id];

      // Mark URL as archived
      archivedUrls.add(metadata.url);

      // Track stats
      if (bucket === 'cameBackTo') {
        cameBackToCount++;
      } else {
        forgottenCount++;
      }

      archived.push(archiveRecord);

      console.log('[AgingEngine] Archived tab:', tab.id, metadata.url, 'bucket:', bucket);
    } catch (err) {
      console.error('[AgingEngine] Failed to archive tab', tab.id, err);
      // Remove from active tabs even on error to prevent retry loops
      delete activeTabs[tab.id];
    }
  }

  // Save updated active tabs
  await saveActiveTabs(activeTabs);

  // Update weekly stats
  await updateWeeklyStats(weekKey, (stats) => ({
    ...stats,
    cameBackTo: (stats.cameBackTo || 0) + cameBackToCount,
    forgotten: (stats.forgotten || 0) + forgottenCount
  }));

  return { archived: archived.length };
}

/**
 * Clean up old archived tabs based on retention setting
 */
async function cleanupOldArchivedTabs(settings) {
  // If retention is 0 (never delete), skip cleanup
  if (!settings.archiveRetentionDays || settings.archiveRetentionDays === 0) {
    return;
  }

  const retentionMs = settings.archiveRetentionDays * 24 * 60 * 60 * 1000;
  const now = Date.now();
  const cutoffTime = now - retentionMs;

  const [archiveById, archiveIndex] = await Promise.all([
    getArchiveById(),
    getArchiveIndex()
  ]);

  // Find archived tabs older than retention period
  const toDelete = [];
  for (const [archiveId, record] of Object.entries(archiveById)) {
    if (record.archivedAt < cutoffTime) {
      toDelete.push(archiveId);
    }
  }

  if (toDelete.length > 0) {
    await removeFromArchive(toDelete);
    console.log('[AgingEngine] Cleaned up', toDelete.length, 'old archived tabs (older than', settings.archiveRetentionDays, 'days)');
  }
}

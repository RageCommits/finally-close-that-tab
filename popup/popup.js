/**
 * Popup - Quick Stats and Actions
 */

import { getWeeklyStats, getWeekKey, getSettings } from '../utils/storage.js';
import { formatDwellTime } from '../utils/dwell.js';

/**
 * Initialize popup
 */
async function init() {
  console.log('[Popup] Initializing');

  // Load stats
  await loadStats();

  // Set up event listeners
  setupEventListeners();
}

/**
 * Load and display stats
 */
async function loadStats() {
  try {
    // Get stats from service worker
    const response = await chrome.runtime.sendMessage({ type: 'getStats' });

    // Display active tab count
    document.getElementById('activeCount').textContent = response.activeTabCount;

    // Display average dwell time
    document.getElementById('avgDwell').textContent = formatDwellTime(response.averageDwell);

    // Get weekly stats
    const weeklyStats = await getWeeklyStats();
    const currentWeek = getWeekKey(Date.now());
    const stats = weeklyStats[currentWeek] || { cameBackTo: 0, forgotten: 0 };

    const archivedThisWeek = (stats.cameBackTo || 0) + (stats.forgotten || 0);
    document.getElementById('archivedCount').textContent = archivedThisWeek;

    // Get settings for threshold display
    const settings = await getSettings();
    const thresholdText = `${settings.agingThresholdValue} ${settings.agingThresholdUnit}`;
    document.getElementById('thresholdDays').textContent = thresholdText;
  } catch (error) {
    console.error('[Popup] Error loading stats:', error);
    document.getElementById('activeCount').textContent = 'Error';
    document.getElementById('archivedCount').textContent = 'Error';
    document.getElementById('avgDwell').textContent = 'Error';
  }
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
  // Settings button
  document.getElementById('settingsBtn')?.addEventListener('click', () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL('settings/settings.html')
    });
    window.close();
  });

  // View Archive button
  document.getElementById('viewArchiveBtn')?.addEventListener('click', () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL('archive/archive.html')
    });
    window.close();
  });

  // Run Aging Cycle button
  document.getElementById('runAgingBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('runAgingBtn');
    btn.disabled = true;
    btn.textContent = 'Running...';

    try {
      await chrome.runtime.sendMessage({ type: 'runAgingCycle' });
      btn.textContent = 'Done!';

      // Reload stats after a short delay
      setTimeout(async () => {
        await loadStats();
        btn.disabled = false;
        btn.textContent = 'Run Aging Cycle Now';
      }, 1000);
    } catch (error) {
      console.error('[Popup] Error running aging cycle:', error);
      btn.textContent = 'Error';
      btn.disabled = false;
    }
  });

}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);

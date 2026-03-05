/**
 * Dwell Time Tracking Utilities
 * Track only when: tab active + window focused + Chrome foreground
 */

// Dwell tracker state (stored in chrome.storage.session for persistence)
const DWELL_STATE_KEY = 'dwellState';

/**
 * Get current dwell tracking state from session storage
 * @returns {Promise<Object>} Dwell state
 */
export async function getDwellState() {
  try {
    const result = await chrome.storage.session.get(DWELL_STATE_KEY);
    return result[DWELL_STATE_KEY] || {
      activeTabId: null,
      windowId: null,
      startTime: null,
      isChromeInForeground: true
    };
  } catch (error) {
    console.error('[Dwell] Failed to get dwell state:', error);
    return {
      activeTabId: null,
      windowId: null,
      startTime: null,
      isChromeInForeground: true
    };
  }
}

/**
 * Save dwell tracking state to session storage
 * @param {Object} state - Dwell state to save
 */
export async function saveDwellState(state) {
  try {
    await chrome.storage.session.set({
      [DWELL_STATE_KEY]: state
    });
  } catch (error) {
    console.error('[Dwell] Failed to save dwell state:', error);
  }
}

/**
 * Start tracking dwell time for a tab
 * @param {number} tabId - Tab ID to track
 * @param {number} windowId - Window ID
 */
export async function startDwellTracking(tabId, windowId) {
  const state = {
    activeTabId: tabId,
    windowId: windowId,
    startTime: Date.now(),
    isChromeInForeground: true
  };

  await saveDwellState(state);
  console.log('[Dwell] Started tracking:', tabId);
}

/**
 * Pause dwell tracking (e.g., when window loses focus)
 * @returns {Promise<number>} Elapsed time in milliseconds since tracking started
 */
export async function pauseDwellTracking() {
  const state = await getDwellState();

  if (!state.activeTabId || !state.startTime) {
    return 0;
  }

  const elapsed = Date.now() - state.startTime;

  // Reset state but keep tab/window info
  const newState = {
    activeTabId: state.activeTabId,
    windowId: state.windowId,
    startTime: null,
    isChromeInForeground: false
  };

  await saveDwellState(newState);
  console.log('[Dwell] Paused tracking:', state.activeTabId, 'elapsed:', elapsed);

  return elapsed;
}

/**
 * Resume dwell tracking (e.g., when window regains focus)
 * @param {number} tabId - Tab ID to resume tracking
 * @param {number} windowId - Window ID
 */
export async function resumeDwellTracking(tabId, windowId) {
  const newState = {
    activeTabId: tabId,
    windowId: windowId,
    startTime: Date.now(),
    isChromeInForeground: true
  };

  await saveDwellState(newState);
  console.log('[Dwell] Resumed tracking:', tabId);
}

/**
 * Stop tracking and get elapsed time
 * @returns {Promise<Object>} { tabId, elapsed }
 */
export async function stopDwellTracking() {
  const state = await getDwellState();

  if (!state.activeTabId) {
    return { tabId: null, elapsed: 0 };
  }

  const elapsed = state.startTime ? Date.now() - state.startTime : 0;
  const tabId = state.activeTabId;

  // Clear state
  await saveDwellState({
    activeTabId: null,
    windowId: null,
    startTime: null,
    isChromeInForeground: true
  });

  console.log('[Dwell] Stopped tracking:', tabId, 'elapsed:', elapsed);

  return { tabId, elapsed };
}

/**
 * Get elapsed time for current dwell session without stopping
 * @returns {Promise<number>} Elapsed time in milliseconds
 */
export async function getElapsedDwellTime() {
  const state = await getDwellState();

  if (!state.startTime) {
    return 0;
  }

  return Date.now() - state.startTime;
}

/**
 * Format dwell time for display
 * @param {number} dwellMs - Dwell time in milliseconds
 * @returns {string} Formatted string (e.g., "2m 30s", "1h 15m")
 */
export function formatDwellTime(dwellMs) {
  // Handle invalid values or zero/very small values
  if (!dwellMs || isNaN(dwellMs) || dwellMs < 1000) {
    return '< 1s';
  }

  const seconds = Math.floor(dwellMs / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);

  if (hours > 0) {
    const remainingMinutes = minutes % 60;
    return `${hours}h ${remainingMinutes}m`;
  } else if (minutes > 0) {
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${seconds}s`;
  }
}

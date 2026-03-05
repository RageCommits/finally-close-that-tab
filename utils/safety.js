/**
 * Safety Rules - Archival Safety Checks
 * Never archive tabs the user needs
 */

// Minimum grace period (10 seconds)
const MIN_GRACE_PERIOD_MS = 10 * 1000;

// Grace period as percentage of aging threshold (10%)
const GRACE_PERIOD_PERCENTAGE = 0.1;

/**
 * Calculate grace period based on aging threshold
 * Grace = 10% of threshold (minimum 10 seconds)
 * Examples:
 *   1 min threshold → 6 sec grace
 *   1 hour threshold → 6 min grace
 *   7 days threshold → 16.8 hours grace
 * @param {number} agingThresholdMs - Aging threshold in milliseconds
 * @returns {number} Grace period in milliseconds
 */
function calculateGracePeriod(agingThresholdMs) {
  const gracePeriod = agingThresholdMs * GRACE_PERIOD_PERCENTAGE;
  return Math.max(gracePeriod, MIN_GRACE_PERIOD_MS);
}

/**
 * Check if a tab is safe to archive
 * @param {Object} tab - Chrome tab object from chrome.tabs.query()
 * @param {Object} metadata - Tab metadata from storage
 * @param {number} agingThresholdMs - Aging threshold in milliseconds (for grace period calculation)
 * @returns {Object} { safe: boolean, reason?: string }
 */
export async function isSafeToArchive(tab, metadata, agingThresholdMs = 7 * 24 * 60 * 60 * 1000) {
  // Never archive pinned tabs
  if (tab.pinned) {
    return { safe: false, reason: 'pinned' };
  }

  // Never archive the currently active tab
  if (tab.active) {
    return { safe: false, reason: 'active' };
  }

  // Never archive tabs playing audio
  if (tab.audible) {
    return { safe: false, reason: 'audible' };
  }

  // Never archive incognito tabs
  if (tab.incognito) {
    return { safe: false, reason: 'incognito' };
  }

  // Never archive tabs that are still loading
  if (tab.status === 'loading') {
    return { safe: false, reason: 'loading' };
  }

  // Never archive internal Chrome pages
  const url = tab.url || '';
  if (url.startsWith('chrome://') ||
      url.startsWith('about:') ||
      url.startsWith('chrome-extension://')) {
    return { safe: false, reason: 'internal' };
  }

  // Don't archive tabs with empty URLs
  if (!url || url === '') {
    return { safe: false, reason: 'no-url' };
  }

  // Grace period: Don't archive tabs that were recently active
  // Grace period is proportional to aging threshold (10% of threshold, min 10 seconds)
  if (metadata && metadata.lastActiveAt) {
    const gracePeriod = calculateGracePeriod(agingThresholdMs);
    const timeSinceActive = Date.now() - metadata.lastActiveAt;

    if (timeSinceActive < gracePeriod) {
      const graceMinutes = Math.round(gracePeriod / 60000);
      console.log('[Safety] Tab recently active:', {
        url: metadata.url,
        timeSinceActive: Math.round(timeSinceActive / 1000) + 's',
        gracePeriod: graceMinutes + 'm',
        threshold: Math.round(agingThresholdMs / 60000) + 'm'
      });
      return { safe: false, reason: 'recent' };
    }
  }

  // All safety checks passed
  return { safe: true };
}

/**
 * Batch check safety for multiple tabs
 * @param {Array<Object>} tabs - Array of Chrome tab objects
 * @param {Object} metadataMap - Object with tabId keys mapping to metadata
 * @param {number} agingThresholdMs - Aging threshold in milliseconds
 * @returns {Promise<Array<Object>>} Array of { tab, metadata, safety } objects
 */
export async function batchCheckSafety(tabs, metadataMap, agingThresholdMs) {
  const results = await Promise.all(
    tabs.map(async (tab) => {
      const metadata = metadataMap[tab.id];
      const safety = await isSafeToArchive(tab, metadata, agingThresholdMs);
      return { tab, metadata, safety };
    })
  );

  return results;
}

/**
 * Filter tabs that are safe to archive
 * @param {Array<Object>} safetyResults - Results from batchCheckSafety
 * @returns {Array<Object>} Array of { tab, metadata } objects that are safe to archive
 */
export function filterSafeTabs(safetyResults) {
  return safetyResults
    .filter(result => result.safety.safe)
    .map(result => ({ tab: result.tab, metadata: result.metadata }));
}

/**
 * Get human-readable reason for why a tab is not safe to archive
 * @param {string} reason - Reason code
 * @returns {string} Human-readable reason
 */
export function getSafetyReasonLabel(reason) {
  const labels = {
    'pinned': 'Tab is pinned',
    'active': 'Tab is currently active',
    'audible': 'Tab is playing audio',
    'incognito': 'Incognito tab',
    'loading': 'Tab is still loading',
    'internal': 'Internal Chrome page',
    'no-url': 'Tab has no URL',
    'recent': 'Recently active (within 24 hours)'
  };

  return labels[reason] || 'Unknown reason';
}

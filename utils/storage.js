/**
 * Storage Schema and Atomic Operations
 * All data stays in chrome.storage.local
 */

// Storage Keys
const STORAGE_KEYS = {
  ACTIVE_TABS: 'activeTabs',
  ARCHIVE_BY_ID: 'archiveById',
  ARCHIVE_INDEX: 'archiveIndex',
  WEEKLY_STATS: 'weeklyStats',
  SETTINGS: 'settings'
};

// Default settings
const DEFAULT_SETTINGS = {
  agingThresholdValue: 7, // Numeric value
  agingThresholdUnit: 'days', // Unit: 'minutes', 'hours', 'days'
  agingCycleHours: 6,
  weeklyDigestEnabled: true,
  weeklyDigestDay: 0, // Sunday
  weeklyDigestHour: 19, // 7pm
  archiveRetentionDays: 90, // Auto-delete archived tabs after 90 days (0 = never)
  restoreToOriginalWindow: true // Restore tabs to their original window
};

/**
 * Get active tabs object
 * @returns {Promise<Object>} Object with tabId keys
 */
export async function getActiveTabs() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ACTIVE_TABS);
  return result[STORAGE_KEYS.ACTIVE_TABS] || {};
}

/**
 * Save active tabs object
 * @param {Object} activeTabs - Object with tabId keys
 */
export async function saveActiveTabs(activeTabs) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.ACTIVE_TABS]: activeTabs
  });
}

/**
 * Atomically update a single tab
 * @param {number} tabId - Tab ID
 * @param {Function} updateFn - Function that takes existing tab data and returns updated data
 */
export async function atomicUpdateTab(tabId, updateFn) {
  const activeTabs = await getActiveTabs();
  const existing = activeTabs[tabId] || {};
  const updated = updateFn(existing);

  // Ensure openedAt is always valid
  if (!updated.openedAt || isNaN(updated.openedAt)) {
    updated.openedAt = Date.now();
  }

  // Ensure dwellMs is always valid
  if (!updated.dwellMs || isNaN(updated.dwellMs) || updated.dwellMs < 0) {
    updated.dwellMs = 0;
  }

  activeTabs[tabId] = updated;
  await saveActiveTabs(activeTabs);
}

/**
 * Remove a tab from active tracking
 * @param {number} tabId - Tab ID to remove
 */
export async function removeActiveTab(tabId) {
  const activeTabs = await getActiveTabs();
  delete activeTabs[tabId];
  await saveActiveTabs(activeTabs);
}

/**
 * Get archive by ID object
 * @returns {Promise<Object>} Object with archiveId keys
 */
export async function getArchiveById() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ARCHIVE_BY_ID);
  return result[STORAGE_KEYS.ARCHIVE_BY_ID] || {};
}

/**
 * Get archive index (sorted array of archive IDs)
 * @returns {Promise<Array<string>>} Array of archive IDs
 */
export async function getArchiveIndex() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.ARCHIVE_INDEX);
  return result[STORAGE_KEYS.ARCHIVE_INDEX] || [];
}

/**
 * Append a record to the archive
 * @param {Object} archiveRecord - Archive record to add
 */
export async function appendToArchive(archiveRecord) {
  const [archiveById, archiveIndex] = await Promise.all([
    getArchiveById(),
    getArchiveIndex()
  ]);

  // Add to archive by ID
  archiveById[archiveRecord.archiveId] = archiveRecord;

  // Add to index (prepend for most recent first)
  archiveIndex.unshift(archiveRecord.archiveId);

  // Save both
  await chrome.storage.local.set({
    [STORAGE_KEYS.ARCHIVE_BY_ID]: archiveById,
    [STORAGE_KEYS.ARCHIVE_INDEX]: archiveIndex
  });
}

/**
 * Remove records from archive
 * @param {Array<string>} archiveIds - Archive IDs to remove
 */
export async function removeFromArchive(archiveIds) {
  const archiveIdSet = new Set(archiveIds);
  const [archiveById, archiveIndex] = await Promise.all([
    getArchiveById(),
    getArchiveIndex()
  ]);

  // Remove from archive by ID
  for (const id of archiveIds) {
    delete archiveById[id];
  }

  // Remove from index
  const newIndex = archiveIndex.filter(id => !archiveIdSet.has(id));

  // Save both
  await chrome.storage.local.set({
    [STORAGE_KEYS.ARCHIVE_BY_ID]: archiveById,
    [STORAGE_KEYS.ARCHIVE_INDEX]: newIndex
  });
}

/**
 * Get weekly stats
 * @returns {Promise<Object>} Object with week keys (e.g., "2024-W09")
 */
export async function getWeeklyStats() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.WEEKLY_STATS);
  return result[STORAGE_KEYS.WEEKLY_STATS] || {};
}

/**
 * Update weekly stats for a specific week
 * @param {string} weekKey - Week key (e.g., "2024-W09")
 * @param {Function} updateFn - Function that takes existing stats and returns updated stats
 */
export async function updateWeeklyStats(weekKey, updateFn) {
  const weeklyStats = await getWeeklyStats();
  const existing = weeklyStats[weekKey] || {
    opened: 0,
    cameBackTo: 0,
    forgotten: 0,
    pending: 0
  };
  weeklyStats[weekKey] = updateFn(existing);
  await chrome.storage.local.set({
    [STORAGE_KEYS.WEEKLY_STATS]: weeklyStats
  });
}

/**
 * Get settings
 * @returns {Promise<Object>} Settings object
 */
export async function getSettings() {
  const result = await chrome.storage.local.get(STORAGE_KEYS.SETTINGS);
  return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEYS.SETTINGS] };
}

/**
 * Save settings
 * @param {Object} settings - Settings to save
 */
export async function saveSettings(settings) {
  await chrome.storage.local.set({
    [STORAGE_KEYS.SETTINGS]: { ...DEFAULT_SETTINGS, ...settings }
  });
}

/**
 * Generate archive ID
 * @param {Object} metadata - Tab metadata
 * @returns {string} Archive ID in format: {weekKey}_{tabId}_{openedAt}
 */
export function generateArchiveId(metadata) {
  const weekKey = getWeekKey(metadata.archivedAt || Date.now());
  return `${weekKey}_${metadata.tabId}_${metadata.openedAt}`;
}

/**
 * Get week key for a timestamp (ISO week format)
 * @param {number} timestamp - Unix timestamp in milliseconds
 * @returns {string} Week key (e.g., "2024-W09")
 */
export function getWeekKey(timestamp) {
  const date = new Date(timestamp);

  // Calculate ISO week number
  const target = new Date(date.valueOf());
  const dayNumber = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNumber + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);

  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
  }

  const weekNumber = 1 + Math.ceil((firstThursday - target) / 604800000);
  const year = new Date(firstThursday).getFullYear();

  return `${year}-W${String(weekNumber).padStart(2, '0')}`;
}

/**
 * Clear all storage (for testing/reset)
 */
export async function clearAllStorage() {
  await chrome.storage.local.clear();
}

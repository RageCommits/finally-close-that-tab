/**
 * Reconciliation - Browser Restart Handling
 * Match stored tabs with runtime tabs after browser restart
 */

import { getActiveTabs, saveActiveTabs, appendToArchive, generateArchiveId } from '../utils/storage.js';
import { classifyIntent } from '../utils/intent.js';
import { getSessionKey } from '../utils/session.js';

// Fuzzy matching time window (5 seconds)
const FUZZY_MATCH_WINDOW_MS = 5000;

/**
 * Reconcile tabs after browser restart
 * Algorithm:
 * 1. Exact URL matching between stored tabs and runtime tabs
 * 2. Fuzzy matching by timestamp for duplicates
 * 3. Archive orphaned records (tabs closed during restart)
 * 4. Add new runtime tabs with fresh metadata
 */
export async function reconcileTabs() {
  console.log('[Reconciliation] Starting tab reconciliation');

  const storedTabs = await getActiveTabs();
  const runtimeTabs = await chrome.tabs.query({});

  const newActiveTabs = {};
  const usedRuntimeIds = new Set();

  console.log('[Reconciliation] Stored tabs:', Object.keys(storedTabs).length);
  console.log('[Reconciliation] Runtime tabs:', runtimeTabs.length);

  // Step 1 & 2: Match stored tabs to runtime tabs
  for (const [oldId, metadata] of Object.entries(storedTabs)) {
    // Try exact URL match first
    let match = runtimeTabs.find(rt =>
      rt.url === metadata.url && !usedRuntimeIds.has(rt.id)
    );

    // If no exact match, try fuzzy matching by timestamp
    if (!match) {
      match = runtimeTabs.find(rt =>
        rt.url === metadata.url &&
        !usedRuntimeIds.has(rt.id) &&
        Math.abs((rt.lastAccessed || 0) - (metadata.lastActiveAt || 0)) < FUZZY_MATCH_WINDOW_MS
      );
    }

    if (match) {
      // Found a match - update tab ID and preserve metadata
      // Ensure openedAt is valid
      const now = Date.now();
      const validOpenedAt = metadata.openedAt && !isNaN(metadata.openedAt) ? metadata.openedAt : now;

      newActiveTabs[match.id] = {
        ...metadata,
        tabId: match.id,
        title: match.title || metadata.title,
        url: match.url || metadata.url,
        openedAt: validOpenedAt
      };
      usedRuntimeIds.add(match.id);
      console.log('[Reconciliation] Matched tab:', oldId, '->', match.id, match.url);
    } else {
      // No match found - tab was closed during restart
      // Don't archive it, just remove from tracking (too aggressive to archive on restart)
      console.log('[Reconciliation] Orphaned tab (not archiving):', oldId, metadata.url);
    }
  }

  // Step 4: Add new runtime tabs that weren't matched
  for (const rt of runtimeTabs) {
    if (!usedRuntimeIds.has(rt.id)) {
      // This is a new tab (opened during restart or session restore)
      const now = Date.now();
      newActiveTabs[rt.id] = {
        tabId: rt.id,
        url: rt.url || '',
        title: rt.title || 'Untitled',
        openedAt: now,
        dwellMs: 0,
        lastActiveAt: rt.active ? now : null,
        intentCategory: classifyIntent(rt.url),
        windowId: rt.windowId
      };
      console.log('[Reconciliation] New tab:', rt.id, rt.url);
    }
  }

  // Save reconciled tabs
  await saveActiveTabs(newActiveTabs);

  console.log('[Reconciliation] Reconciliation complete. Active tabs:', Object.keys(newActiveTabs).length);
}

/**
 * Archive an orphaned tab (closed during restart)
 */
async function archiveOrphanedTab(metadata) {
  const now = Date.now();

  const archiveRecord = {
    archiveId: generateArchiveId({ ...metadata, archivedAt: now }),
    url: metadata.url,
    title: metadata.title,
    openedAt: metadata.openedAt,
    archivedAt: now,
    dwellMs: metadata.dwellMs || 0,
    bucket: (metadata.dwellMs || 0) >= 10000 ? 'cameBackTo' : 'forgotten',
    intentCategory: metadata.intentCategory,
    sessionGroup: getSessionKey(now),
    windowId: metadata.windowId || null
  };

  await appendToArchive(archiveRecord);
  console.log('[Reconciliation] Archived orphaned tab:', metadata.url);
}

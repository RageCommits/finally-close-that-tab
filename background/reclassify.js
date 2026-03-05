/**
 * Re-classify all existing tabs with new intent categories
 */

import { getActiveTabs, saveActiveTabs, getArchiveById } from '../utils/storage.js';
import { classifyIntent } from '../utils/intent.js';

export async function reclassifyAllTabs() {
  console.log('[Reclassify] Starting re-classification of all active tabs');

  const activeTabs = await getActiveTabs();
  let reclassified = 0;

  for (const [tabId, metadata] of Object.entries(activeTabs)) {
    const newCategory = classifyIntent(metadata.url);

    if (metadata.intentCategory !== newCategory) {
      console.log('[Reclassify] Tab', tabId, metadata.url);
      console.log('  Old:', metadata.intentCategory, '→ New:', newCategory);

      activeTabs[tabId].intentCategory = newCategory;
      reclassified++;
    }
  }

  await saveActiveTabs(activeTabs);
  console.log('[Reclassify] Re-classified', reclassified, 'active tabs');

  return { reclassified };
}

export async function reclassifyArchivedTabs() {
  console.log('[Reclassify] Starting re-classification of archived tabs');

  const archiveById = await getArchiveById();
  let reclassified = 0;

  for (const [archiveId, record] of Object.entries(archiveById)) {
    const newCategory = classifyIntent(record.url);

    if (record.intentCategory !== newCategory) {
      console.log('[Reclassify] Archived tab', archiveId, record.url);
      console.log('  Old:', record.intentCategory, '→ New:', newCategory);

      archiveById[archiveId].intentCategory = newCategory;
      reclassified++;
    }
  }

  await chrome.storage.local.set({ archiveById });
  console.log('[Reclassify] Re-classified', reclassified, 'archived tabs');

  return { reclassified };
}

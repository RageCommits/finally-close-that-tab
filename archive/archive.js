/**
 * Archive Page - UI Logic
 */

import { getArchiveById, getArchiveIndex, removeFromArchive } from '../utils/storage.js';
import { groupBySession, getSessionLabel, sortSessions } from '../utils/session.js';
import { formatDwellTime } from '../utils/dwell.js';
import { getAllIntentCategories } from '../utils/intent.js';

// State
let allArchiveRecords = [];
let currentFilter = 'all';
let searchQuery = '';
let selectedTabs = new Set();

// Recently archived threshold (24 hours)
const RECENTLY_ARCHIVED_THRESHOLD_MS = 24 * 60 * 60 * 1000;

/**
 * Initialize the archive page
 */
async function init() {
  console.log('[Archive] Initializing archive page');

  // Load archive data
  await loadArchive();

  // Auto-fix missing categories
  await autoFixCategories();

  // Set up event listeners
  setupEventListeners();

  // Render initial view
  render();
}

/**
 * Load archive data from storage
 */
async function loadArchive() {
  const [archiveById, archiveIndex] = await Promise.all([
    getArchiveById(),
    getArchiveIndex()
  ]);

  // Convert to array and sort by archivedAt (most recent first)
  allArchiveRecords = archiveIndex
    .map(id => archiveById[id])
    .filter(record => record); // Filter out any undefined records

  console.log('[Archive] Loaded', allArchiveRecords.length, 'archived tabs');
}

/**
 * Auto-fix missing or invalid categories and dwell times
 */
async function autoFixCategories() {
  const { classifyIntent } = await import('../utils/intent.js');
  const archiveById = await getArchiveById();

  let fixed = 0;

  for (const [id, record] of Object.entries(archiveById)) {
    let recordFixed = false;

    // Fix renamed "video" to "entertainment" category
    if (record.intentCategory === 'video') {
      archiveById[id].intentCategory = 'entertainment';
      recordFixed = true;
    }

    // Fix invalid categories
    if (!record.intentCategory || record.intentCategory === 'general' || record.intentCategory === 'undefined') {
      const correctCategory = classifyIntent(record.url);
      if (correctCategory && correctCategory !== record.intentCategory) {
        archiveById[id].intentCategory = correctCategory;
        recordFixed = true;
      }
    }

    // Fix invalid dwell times
    if (!record.dwellMs || isNaN(record.dwellMs) || record.dwellMs < 0) {
      archiveById[id].dwellMs = 0;
      recordFixed = true;
    }

    if (recordFixed) {
      fixed++;
    }
  }

  if (fixed > 0) {
    await chrome.storage.local.set({ archiveById });
    console.log('[Archive] Auto-fixed', fixed, 'tabs (categories and dwell times)');

    // Reload archive data
    await loadArchive();
  }
}

/**
 * Set up event listeners
 */
function setupEventListeners() {
  // Search input with debounce for better performance
  let searchTimeout;
  document.getElementById('searchInput')?.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      searchQuery = e.target.value.toLowerCase();
      document.getElementById('clearSearchBtn').style.display = searchQuery ? 'flex' : 'none';
      render();
    }, 150);
  });

  // Clear search button
  document.getElementById('clearSearchBtn')?.addEventListener('click', () => {
    const searchInput = document.getElementById('searchInput');
    searchInput.value = '';
    searchQuery = '';
    document.getElementById('clearSearchBtn').style.display = 'none';
    render();
  });

  // Select all checkbox
  document.getElementById('selectAllCheckbox')?.addEventListener('change', (e) => {
    if (e.target.checked) {
      // Select all visible tabs
      allArchiveRecords.forEach(r => selectedTabs.add(r.archiveId));
    } else {
      // Deselect all
      selectedTabs.clear();
    }
    updateSelectionUI();
    render();
  });

  // Restore selected button
  document.getElementById('restoreSelectedBtn')?.addEventListener('click', async () => {
    const count = selectedTabs.size;
    const confirmed = confirm(`Restore ${count} selected tab${count !== 1 ? 's' : ''}?`);

    if (confirmed) {
      await chrome.runtime.sendMessage({
        type: 'restoreTabs',
        archiveIds: Array.from(selectedTabs)
      });
      selectedTabs.clear();
      await loadArchive();
      updateSelectionUI();
      render();
    }
  });

  // Delete selected button
  document.getElementById('deleteSelectedBtn')?.addEventListener('click', async () => {
    const count = selectedTabs.size;
    const confirmed = confirm(`Delete ${count} selected tab${count !== 1 ? 's' : ''}?`);

    if (confirmed) {
      await removeFromArchive(Array.from(selectedTabs));
      selectedTabs.clear();
      await loadArchive();
      updateSelectionUI();
      render();
    }
  });

  // Filter buttons
  const filterButtons = document.querySelectorAll('.filter-btn');
  filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      // Update active state
      filterButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Update filter and re-render
      currentFilter = btn.dataset.filter;
      render();
    });
  });

  // Restore all button
  document.getElementById('restoreAllBtn')?.addEventListener('click', async () => {
    const recentRecords = getRecentlyArchived();
    const archiveIds = recentRecords.map(r => r.archiveId);

    if (archiveIds.length > 0) {
      await restoreTabs(archiveIds);
      await loadArchive();
      render();
    }
  });

  // Settings button
  document.getElementById('settingsBtn')?.addEventListener('click', () => {
    chrome.tabs.create({
      url: chrome.runtime.getURL('settings/settings.html')
    });
  });

  // Delete All button
  document.getElementById('deleteAllBtn')?.addEventListener('click', async () => {
    const count = allArchiveRecords.length;

    if (count === 0) {
      alert('No archived tabs to delete');
      return;
    }

    const confirmed = confirm(
      `Are you sure you want to delete ALL ${count} archived tabs?\n\n` +
      `This action cannot be undone!`
    );

    if (confirmed) {
      const archiveIds = allArchiveRecords.map(r => r.archiveId);
      await removeFromArchive(archiveIds);
      await loadArchive();
      render();
      alert(`Deleted ${count} archived tabs`);
    }
  });
}

/**
 * Render the archive page
 */
function render() {
  // Filter records by intent category
  let filteredRecords = currentFilter === 'all'
    ? allArchiveRecords
    : allArchiveRecords.filter(r => r.intentCategory === currentFilter);

  // Filter by search query
  if (searchQuery) {
    filteredRecords = filteredRecords.filter(r =>
      r.title.toLowerCase().includes(searchQuery) ||
      r.url.toLowerCase().includes(searchQuery)
    );
  }

  // Update archive count
  const countEl = document.getElementById('archiveCount');
  if (countEl) {
    countEl.textContent = `${allArchiveRecords.length} tab${allArchiveRecords.length !== 1 ? 's' : ''}`;
  }

  // Show/hide empty state and delete button
  const emptyState = document.getElementById('emptyState');
  const archiveActions = document.getElementById('archiveActions');

  if (allArchiveRecords.length === 0) {
    emptyState.style.display = 'block';
    document.querySelector('.archive-grid').style.display = 'none';
    document.getElementById('recentStrip').style.display = 'none';
    if (archiveActions) archiveActions.style.display = 'none';
    return;
  } else {
    emptyState.style.display = 'none';
    document.querySelector('.archive-grid').style.display = 'grid';
    if (archiveActions) archiveActions.style.display = 'flex';
  }

  // Render recently archived strip
  renderRecentlyArchived();

  // Split into buckets
  const cameBackTo = filteredRecords.filter(r => r.bucket === 'cameBackTo');
  const forgotten = filteredRecords.filter(r => r.bucket === 'forgotten');

  // Render columns
  renderColumn('cameBackToList', cameBackTo);
  renderColumn('forgottenList', forgotten);

  // Update selection UI
  updateSelectionUI();
}

/**
 * Render recently archived strip
 */
function renderRecentlyArchived() {
  const recentRecords = getRecentlyArchived();
  const recentStrip = document.getElementById('recentStrip');
  const recentList = document.getElementById('recentList');

  if (recentRecords.length === 0) {
    recentStrip.style.display = 'none';
    return;
  }

  recentStrip.style.display = 'block';
  recentList.innerHTML = '';

  for (const record of recentRecords) {
    const item = createTabItem(record, true);
    recentList.appendChild(item);
  }
}

/**
 * Get recently archived records (last 24 hours)
 * Limited to top 5 most recent
 */
function getRecentlyArchived() {
  const now = Date.now();
  const recent = allArchiveRecords.filter(r =>
    now - r.archivedAt < RECENTLY_ARCHIVED_THRESHOLD_MS
  );

  // Sort by archivedAt (most recent first) and limit to 5
  return recent
    .sort((a, b) => b.archivedAt - a.archivedAt)
    .slice(0, 5);
}

/**
 * Render a column (cameBackTo or forgotten)
 */
function renderColumn(columnId, records) {
  const column = document.getElementById(columnId);
  const columnParent = column.parentElement;

  if (records.length === 0) {
    // Hide the entire column card when empty
    columnParent.style.display = 'none';
    return;
  }

  // Show the column if it was hidden
  columnParent.style.display = 'block';

  // Group by session
  const sessions = groupBySession(records);
  const sortedSessionKeys = sortSessions(Object.keys(sessions));

  column.innerHTML = '';

  for (const sessionKey of sortedSessionKeys) {
    const sessionRecords = sessions[sessionKey];
    const sessionGroup = createSessionGroup(sessionKey, sessionRecords);
    column.appendChild(sessionGroup);
  }
}

/**
 * Create a session group element
 */
function createSessionGroup(sessionKey, records) {
  const group = document.createElement('div');
  group.className = 'session-group';

  // Session header
  const header = document.createElement('div');
  header.className = 'session-header';
  header.textContent = `${getSessionLabel(sessionKey)} (${records.length})`;
  group.appendChild(header);

  // Session items
  const items = document.createElement('div');
  items.className = 'session-items';

  for (const record of records) {
    const item = createTabItem(record);
    items.appendChild(item);
  }

  group.appendChild(items);

  // Toggle collapse on header click
  header.addEventListener('click', () => {
    items.classList.toggle('collapsed');
  });

  return group;
}

/**
 * Create a tab item element
 */
function createTabItem(record, isRecent = false) {
  const item = document.createElement('div');
  item.className = 'tab-item';
  if (isRecent) {
    item.classList.add('recent');
  }

  // Checkbox
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.className = 'tab-checkbox';
  checkbox.checked = selectedTabs.has(record.archiveId);
  checkbox.addEventListener('change', (e) => {
    e.stopPropagation();
    if (checkbox.checked) {
      selectedTabs.add(record.archiveId);
    } else {
      selectedTabs.delete(record.archiveId);
    }
    updateSelectionUI();
  });
  item.appendChild(checkbox);

  // Favicon
  const favicon = document.createElement('img');
  favicon.className = 'tab-favicon';
  favicon.src = getFaviconUrl(record.url);
  favicon.alt = '';
  item.appendChild(favicon);

  // Tab info
  const info = document.createElement('div');
  info.className = 'tab-info';

  const title = document.createElement('div');
  title.className = 'tab-title';
  title.textContent = record.title;
  info.appendChild(title);

  const url = document.createElement('div');
  url.className = 'tab-url';
  url.textContent = record.url;
  url.title = record.url; // Show full URL on hover
  info.appendChild(url);

  const meta = document.createElement('div');
  meta.className = 'tab-meta';
  meta.textContent = `Dwell: ${formatDwellTime(record.dwellMs)}`;
  info.appendChild(meta);

  item.appendChild(info);

  // Actions
  const actions = document.createElement('div');
  actions.className = 'tab-actions';

  // Restore button
  const restoreBtn = document.createElement('button');
  restoreBtn.className = 'btn-icon';
  restoreBtn.textContent = '↩️';
  restoreBtn.title = 'Restore tab';
  restoreBtn.addEventListener('click', async () => {
    await restoreTabs([record.archiveId]);
    await loadArchive();
    render();
  });
  actions.appendChild(restoreBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.className = 'btn-icon';
  deleteBtn.textContent = '🗑️';
  deleteBtn.title = 'Delete from archive';
  deleteBtn.addEventListener('click', async () => {
    if (confirm('Delete this tab from the archive?')) {
      await removeFromArchive([record.archiveId]);
      await loadArchive();
      render();
    }
  });
  actions.appendChild(deleteBtn);

  item.appendChild(actions);

  return item;
}

/**
 * Get favicon URL for a given page URL
 */
function getFaviconUrl(url) {
  try {
    const urlObj = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${urlObj.hostname}&sz=32`;
  } catch {
    return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg"/>';
  }
}

/**
 * Restore tabs from archive
 */
async function restoreTabs(archiveIds) {
  const response = await chrome.runtime.sendMessage({
    type: 'restoreTabs',
    archiveIds: archiveIds
  });

  console.log('[Archive] Restored', response.restored, 'tabs');
}

/**
 * Update selection UI (checkboxes, counts, buttons)
 */
function updateSelectionUI() {
  const count = selectedTabs.size;
  const countEl = document.getElementById('selectedCount');
  const countRestoreEl = document.getElementById('selectedCountRestore');
  const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
  const restoreSelectedBtn = document.getElementById('restoreSelectedBtn');
  const selectAllCheckbox = document.getElementById('selectAllCheckbox');

  // Update counts
  if (countEl) {
    countEl.textContent = count;
  }
  if (countRestoreEl) {
    countRestoreEl.textContent = count;
  }

  // Show/hide buttons
  if (deleteSelectedBtn) {
    deleteSelectedBtn.style.display = count > 0 ? 'block' : 'none';
  }
  if (restoreSelectedBtn) {
    restoreSelectedBtn.style.display = count > 0 ? 'block' : 'none';
  }

  // Update select all checkbox state
  if (selectAllCheckbox) {
    selectAllCheckbox.checked = count > 0 && count === allArchiveRecords.length;
    selectAllCheckbox.indeterminate = count > 0 && count < allArchiveRecords.length;
  }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', init);

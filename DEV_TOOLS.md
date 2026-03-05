# Developer Tools & Debugging

## Re-classify All Tabs

If you update the intent categories and want to re-classify existing tabs, run these in the **service worker console**:

### Re-classify Active Tabs
```javascript
chrome.runtime.sendMessage({ type: 'reclassifyTabs' }, (response) => {
  console.log('Re-classified', response.reclassified, 'active tabs');
});
```

### Re-classify Archived Tabs
```javascript
chrome.runtime.sendMessage({ type: 'reclassifyArchive' }, (response) => {
  console.log('Re-classified', response.reclassified, 'archived tabs');
});
```

### Re-classify Everything (Both Active + Archived)
```javascript
// Run both in sequence
chrome.runtime.sendMessage({ type: 'reclassifyTabs' }, (r1) => {
  console.log('Active:', r1.reclassified);
  chrome.runtime.sendMessage({ type: 'reclassifyArchive' }, (r2) => {
    console.log('Archived:', r2.reclassified);
    console.log('Total re-classified:', r1.reclassified + r2.reclassified);
  });
});
```

This will:
- Go through all tabs (active and archived)
- Re-run intent classification with new patterns
- Update categories immediately

## Useful Console Commands

### Check Active Tabs
```javascript
chrome.storage.local.get('activeTabs', (data) => {
  const tabs = data.activeTabs || {};
  console.table(Object.values(tabs));
});
```

### Check Archive
```javascript
chrome.storage.local.get(['archiveById', 'archiveIndex'], (data) => {
  console.log('Total archived:', data.archiveIndex?.length || 0);
  console.table(Object.values(data.archiveById || {}).slice(0, 10));
});
```

### Trigger Aging Cycle Manually
```javascript
chrome.runtime.sendMessage({ type: 'runAgingCycle' });
```

### Clear All Errors
Go to: `chrome://extensions/?errors=<extension-id>` and click "Clear all"

## Testing Quick Archival

1. Set aging threshold to **1 minute** in settings
2. Set cycle frequency to **1 hour** in settings
3. Wait 1 minute
4. Run aging cycle manually from popup
5. Check archive page

OR run this in service worker console:
```javascript
// Archive tabs older than 10 seconds (for testing)
chrome.storage.local.get('activeTabs', async (data) => {
  const tabs = data.activeTabs || {};
  const now = Date.now();

  for (const [id, tab] of Object.entries(tabs)) {
    if (now - tab.openedAt > 10000) { // 10 seconds
      console.log('Old tab:', tab.url);
    }
  }
});
```

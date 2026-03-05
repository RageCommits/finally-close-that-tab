# Finally Close That Tab

A Chrome extension that automatically archives idle tabs based on user behavior. No more tab overload.

## Features

- **Automatic Tab Archiving**: Tabs older than your threshold (default: 7 days) are automatically archived
- **Smart Safety Rules**: Never archives pinned, active, audible, or recently-used tabs
- **Dwell Time Tracking**: Tracks how much time you actually spend on each tab
- **Intent Classification**: Categorizes tabs by purpose (Read, Buy, Debug, Research, Watch, General)
- **Session Grouping**: Groups archived tabs by 30-minute sessions
- **Two-Bucket System**: Separates tabs you "came back to" from those you "forgot"
- **Weekly Digest**: Optional summary notifications
- **100% Local**: All data stays on your machine, no external requests

## Installation

### Load Unpacked Extension (Development)

1. Open Chrome and navigate to `chrome://extensions`
2. Enable "Developer mode" (toggle in top-right corner)
3. Click "Load unpacked"
4. Select the `finallyCloseThatTab` directory
5. The extension should now be loaded and active

### Verify Installation

- Click the extension icon in the toolbar to see the popup
- Open the archive page by clicking "View Archive" in the popup
- Check the browser console for `[ServiceWorker] Loaded` message

## Usage

### Basic Operation

1. **Use Chrome normally** - The extension tracks all your tabs automatically
2. **Tabs age naturally** - After 7 days (configurable), idle tabs become candidates for archival
3. **Aging cycle runs automatically** - Every 6 hours, the extension archives eligible tabs
4. **View your archive** - Click the extension icon and select "View Archive"

### Manual Controls

- **Run aging cycle manually**: Click "Run Aging Cycle Now" in the popup
- **Restore tabs**: Click the restore icon (↩️) next to any archived tab
- **Restore all recent**: Click "Restore All" in the Recently Archived strip
- **Delete from archive**: Click the delete icon (🗑️) to permanently remove

### Archive Page

- **Intent Filters**: Filter tabs by category (Read, Buy, Debug, etc.)
- **Two Columns**:
  - **Came Back To**: Tabs you spent 10+ seconds on
  - **Forgotten**: Tabs you never returned to
- **Session Groups**: Tabs grouped by 30-minute windows
- **Recently Archived**: Special section for tabs archived in the last 24 hours

## Architecture

### Data Flow

```
Tab Events → Service Worker → Storage → Aging Engine → Archive
                ↓                             ↓
         Dwell Tracking              Weekly Digest
```

### Key Components

- **Service Worker** (`background/service-worker.js`): Event orchestration
- **Reconciliation** (`background/reconciliation.js`): Browser restart handling
- **Aging Engine** (`background/aging-engine.js`): Core archival logic
- **Digest** (`background/digest.js`): Weekly notifications
- **Storage** (`utils/storage.js`): Data persistence
- **Dwell Tracking** (`utils/dwell.js`): Time tracking
- **Intent Classification** (`utils/intent.js`): URL pattern matching
- **Safety Rules** (`utils/safety.js`): Archival protection

### Storage Schema

#### Active Tabs
```javascript
{
  "123": {
    tabId: 123,
    url: "https://example.com",
    title: "Example Domain",
    openedAt: 1709136000000,
    dwellMs: 45000,
    lastActiveAt: 1709136045000,
    intentCategory: "read"
  }
}
```

#### Archive Records
```javascript
{
  "2024-W09_123_1709136000000": {
    archiveId: "2024-W09_123_1709136000000",
    url: "https://example.com",
    title: "Example Domain",
    openedAt: 1709136000000,
    archivedAt: 1709740800000,
    dwellMs: 45000,
    bucket: "cameBackTo",
    intentCategory: "read",
    sessionGroup: "2024-03-06T19:30"
  }
}
```

## Configuration

Current settings (hardcoded in `utils/storage.js`):

- **Aging Threshold**: 7 days (configurable 3-30 days)
- **Aging Cycle Frequency**: 6 hours
- **Max Archive Per Cycle**: 50 tabs
- **Grace Period**: 24 hours after last activity
- **Dwell Threshold**: 10 seconds for "came back to"
- **Session Window**: 30 minutes
- **Weekly Digest**: Sunday at 7pm (configurable)

## Development

### File Structure

```
finallyCloseThatTab/
├── manifest.json
├── background/
│   ├── service-worker.js
│   ├── reconciliation.js
│   ├── aging-engine.js
│   └── digest.js
├── utils/
│   ├── storage.js
│   ├── intent.js
│   ├── session.js
│   ├── safety.js
│   └── dwell.js
├── archive/
│   ├── archive.html
│   ├── archive.css
│   └── archive.js
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
└── assets/
    └── icons/
```

### Testing

#### Manual Tests

1. **Tab Tracking**:
   - Open 10 tabs
   - Switch between them
   - Check `chrome.storage.local` → `activeTabs` for correct dwell times

2. **Reconciliation**:
   - Open tabs, close browser, reopen
   - Check console for reconciliation logs
   - Verify tabs are matched correctly

3. **Aging Cycle**:
   - Use popup to run aging cycle manually
   - Verify tabs are archived
   - Check archive page

4. **Restore**:
   - Restore tabs from archive
   - Verify they reopen correctly

#### Debug Console

- **Service Worker Console**: `chrome://extensions` → "Inspect views: service worker"
- **Archive Page Console**: Right-click archive page → "Inspect"
- **Popup Console**: Right-click popup → "Inspect"

### Common Issues

1. **Service worker not starting**:
   - Check for syntax errors in console
   - Reload extension

2. **Tabs not being tracked**:
   - Check `chrome.storage.local` for `activeTabs`
   - Verify service worker is running

3. **Aging cycle not running**:
   - Check `chrome.alarms` via console: `chrome.alarms.getAll(console.log)`
   - Manually trigger via popup

## Privacy

- **No external requests**: All data stays local
- **No analytics**: Zero tracking
- **No accounts**: No sign-up required
- **Open source**: Code is fully auditable

## Future Enhancements

- Settings page for user configuration
- Export/import archive data
- Search functionality in archive
- Custom intent categories
- Tab groups support
- Keyboard shortcuts
- Dark mode

## License

MIT License - See LICENSE file for details

## Credits

Built with Claude Code following the detailed implementation plan.

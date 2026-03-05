# Store Assets Guide

## Required Assets for Chrome Web Store

### 1. Small Promotional Tile (440x280px)
**Required:** Yes
**Format:** PNG or JPEG
**Size:** Exactly 440x280 pixels

**Design suggestions:**
- Feature the extension icon prominently
- Include extension name "Finally Close That Tab"
- Show a key benefit: "Automatically archive idle tabs"
- Use clean, professional design
- Brand colors from the icon (yellow, blue)

**Tools:**
- Figma (free): https://figma.com
- Canva (free): https://canva.com
- Photoshop/GIMP

**Template:**
```
- Background: Clean gradient or solid color
- Icon: Centered or left-aligned, large
- Text: Extension name + tagline
- Keep it simple and readable at small sizes
```

### 2. Screenshots (1280x800 or 640x400)
**Required:** At least 1, recommended 3-5
**Format:** PNG or JPEG
**Size:** 1280x800 or 640x400 pixels (16:10 ratio)

**How to capture:**

#### macOS:
1. Open extension in Chrome
2. Press Cmd+Shift+4, then press Space
3. Click on the Chrome window
4. Resize to 1280x800 if needed

#### Recommended screenshots:
1. **Popup view** - showing stats and buttons
2. **Archive page** - with several archived tabs visible
3. **Settings page** - showing configuration options
4. **Search in action** - filtering tabs
5. **Weekly notification** - screenshot of the notification

**Tips:**
- Use clean, representative data (no personal URLs)
- Show the extension in action
- Add annotations or highlights if helpful
- Ensure text is readable
- Use consistent browser window size

### 3. Store Icon (128x128)
✅ Already created: `/assets/icons/icon-128.png`

## Taking Screenshots

### For Popup (320px wide):
1. Click extension icon
2. Take screenshot
3. Crop to 1280x800 with popup centered
4. Add clean background or blur the background

### For Full Pages (Archive/Settings):
1. Open the page
2. Zoom to fit content nicely (Cmd/Ctrl + 0 for 100%)
3. Use browser dev tools to set viewport to 1280x800:
   - Open DevTools (F12)
   - Toggle device toolbar (Cmd+Shift+M)
   - Set to 1280x800
   - Take screenshot using DevTools screenshot feature
4. Or use system screenshot and crop

### Clean Up:
- Remove any personal information
- Use example/demo data
- Ensure no console errors visible
- Close any unrelated browser tabs in the background

## Example Content for Screenshots

### Popup Stats:
- Active Tabs: 23
- Archived This Week: 15
- Avg. Dwell Time: 7m 45s

### Archive Page:
- Mix of categories (Code, Shopping, Entertainment)
- Various URLs (GitHub, Amazon, Netflix)
- Different timestamps
- Show search bar with example search

### Settings Page:
- Show all settings with recommended values
- Highlight key features

## After Creating Assets

1. Save all assets to this directory:
   - `promotional-tile-440x280.png`
   - `screenshot-1-popup.png`
   - `screenshot-2-archive.png`
   - `screenshot-3-settings.png`
   - etc.

2. Review them at actual size
3. Ensure they look professional and clear
4. Upload to Chrome Web Store during submission

## Privacy Note
⚠️ Make sure no personal URLs, private information, or sensitive data appears in screenshots!

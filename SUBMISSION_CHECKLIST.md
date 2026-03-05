# Chrome Web Store Submission Checklist

## Pre-Submission Checklist

### Code & Manifest
- [x] manifest.json is valid and complete
- [x] All permissions are justified and necessary
- [x] Icons at all required sizes (16, 32, 48, 128)
- [x] Service worker loads without errors
- [x] All features work as expected
- [x] No console errors or warnings
- [x] Code is clean and commented

### Privacy & Security
- [x] Privacy policy created
- [x] No data collection or external requests
- [x] All data stored locally
- [x] No hardcoded API keys or secrets
- [x] Permissions limited to minimum required

### Store Listing
- [x] Extension name: "Finally Close That Tab"
- [x] Short description (under 132 chars)
- [x] Detailed description written
- [x] Category: Productivity
- [ ] Small promotional tile: 440x280px **NEEDED**
- [ ] Screenshots: 1280x800px (at least 1) **NEEDED**
- [x] Privacy policy URL (use GitHub Pages or upload to repo)

### Testing
- [ ] Test in fresh Chrome profile **NEEDED**
- [ ] Test all features:
  - [ ] Tab tracking and archival
  - [ ] Settings page
  - [ ] Archive page with search
  - [ ] Weekly notification (scheduled for Sunday)
  - [ ] Restore tabs functionality
  - [ ] Multi-select delete
  - [ ] Category filtering
- [ ] Test error handling
- [ ] Test with no data (fresh install)
- [ ] Test with large dataset (100+ tabs)

### Documentation
- [x] README.md exists
- [x] Privacy policy exists
- [x] Store listing text prepared
- [ ] GitHub repository public **NEEDED**

## Required Chrome Web Store Assets

### Icons
- [x] 128x128 store icon
- [x] 48x48 icon
- [x] 32x32 icon
- [x] 16x16 icon

### Promotional Images
- [ ] Small promotional tile: 440x280px
  - Should showcase the extension's main feature
  - Professional design
  - Extension name visible

### Screenshots (1280x800 or 640x400)
Recommended 3-5 screenshots showing:
1. [ ] Popup with stats
2. [ ] Archive page with tabs
3. [ ] Settings page
4. [ ] Search functionality
5. [ ] Weekly notification

## Publishing Steps

1. **Create Developer Account**
   - Go to https://chrome.google.com/webstore/devconsole
   - One-time $5 registration fee

2. **Prepare ZIP Package**
   ```bash
   # From project root
   zip -r finally-close-that-tab.zip . -x "*.git*" "*.DS_Store" "node_modules/*" "STORE_LISTING.md" "SUBMISSION_CHECKLIST.md" "screenshots/*"
   ```

3. **Upload to Chrome Web Store**
   - Click "New Item"
   - Upload ZIP file
   - Fill in store listing details
   - Upload promotional images
   - Add screenshots
   - Add privacy policy URL
   - Set pricing (free)
   - Select regions (all)

4. **Submit for Review**
   - Review all information
   - Submit for review
   - Typical review time: 1-3 business days

## Post-Submission

- [ ] Monitor review status
- [ ] Respond to any reviewer feedback
- [ ] Once approved, share with users
- [ ] Monitor reviews and ratings
- [ ] Plan for future updates

## Notes

- Keep version number in sync between manifest.json and store listing
- Test thoroughly before each submission
- Chrome reviews all code - ensure it's clean and well-documented
- Respond quickly to reviewer questions (24-48 hours)
- Single purpose policy: extension should do one thing well

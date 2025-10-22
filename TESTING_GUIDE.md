# 🧪 Local Testing Guide - Google Meet Transcript Extension

## 📥 Loading Extension in Chrome (Developer Mode)

### Step 1: Enable Developer Mode
1. **Open Chrome** and navigate to: `chrome://extensions/`
2. **Enable Developer Mode** - Toggle the switch in the top-right corner
3. You should see new buttons appear: "Load unpacked", "Pack extension", etc.

### Step 2: Load Your Extension
1. **Click "Load unpacked"** 
2. **Navigate to and select** the `/dist` folder (not the zip file!)
   - Path: `/Users/miketran/WebstormProjects/transcript_chrome_extension/dist`
3. **Click "Select Folder"**
4. Your extension should now appear in the extensions list

### Step 3: Verify Installation
- ✅ Extension appears in Chrome extensions page
- ✅ Extension icon visible in Chrome toolbar
- ✅ No error messages in the extension card

## 🔍 Testing the Extension

### Test 1: Basic Functionality
1. **Navigate to Google Meet:** Go to `https://meet.google.com/`
2. **Start or Join a Meeting** (you can join your own meeting)
3. **Enable Captions:** Click the captions button in Google Meet
4. **Check Extension Icon:** Should show a badge or status indicator
5. **Click Extension Icon:** Popup should open showing status

### Test 2: Transcript Capture
1. **Speak in the meeting** or have someone else speak
2. **Wait for captions** to appear in Google Meet
3. **Check extension popup** - should show captured transcripts
4. **Verify speaker names** are correctly identified
5. **Test export functionality** - try exporting as TXT

### Test 3: Settings & Options
1. **Right-click extension icon** → "Options" 
2. **Test settings page** - verify all tabs work (General, Export, History, Privacy)
3. **Change settings** and verify they save
4. **Check session history** after a meeting

## 🐛 Troubleshooting Common Issues

### Extension Not Loading
**Error:** "Manifest file is missing or unreadable"
- **Solution:** Make sure you selected the `/dist` folder, not the root project folder

### Extension Not Working on Google Meet
**Error:** No badge or popup shows "Not on Google Meet"
- **Solution:** 
  1. Make sure you're on `meet.google.com` (not `meet.google.com` preview page)
  2. Try refreshing the Google Meet page
  3. Check that captions are enabled in the meeting

### No Transcripts Captured
**Error:** Extension popup shows 0 lines captured
- **Solution:**
  1. **Enable captions** in Google Meet (essential!)
  2. Make sure someone is speaking in the meeting
  3. Check browser console for errors (F12 → Console tab)
  4. Try refreshing the Google Meet page

### Popup Not Opening
**Error:** Clicking extension icon does nothing
- **Solution:**
  1. Check for JavaScript errors in extension (go to `chrome://extensions/` → "Details" → "Inspect views: popup")
  2. Try disabling and re-enabling the extension
  3. Make sure you're on a Google Meet page

## 🔧 Developer Testing Tools

### View Extension Console Logs
1. **Go to:** `chrome://extensions/`
2. **Find your extension** → Click "Details" 
3. **Click "Inspect views"** next to:
   - `background page` (for background.js logs)
   - `popup.html` (for popup.js logs) 
   - `options.html` (for options.js logs)

### View Content Script Logs  
1. **Open Google Meet** in a tab
2. **Press F12** to open developer tools
3. **Go to Console tab**
4. **Look for logs** starting with `[TranscriptCapture]`

### Chrome Extension Error Checking
1. **Go to:** `chrome://extensions/`
2. **Look for red error text** under your extension
3. **Click "Errors"** if any exist to see details

## 📝 Testing Checklist

### Pre-Meeting Setup
- [ ] Extension loaded in Chrome successfully
- [ ] Extension icon visible in toolbar
- [ ] No errors in `chrome://extensions/`
- [ ] Popup opens when clicking extension icon

### During Meeting Test
- [ ] Join Google Meet session
- [ ] Enable captions in Google Meet
- [ ] Extension badge shows activity/count
- [ ] Popup shows "Capturing Transcripts" status
- [ ] Real-time transcript preview updating
- [ ] Speaker names correctly identified
- [ ] Participant count accurate

### Export Test
- [ ] Export button enabled after capturing transcripts
- [ ] TXT export downloads successfully
- [ ] JSON export contains correct data structure
- [ ] CSV export opens in spreadsheet software
- [ ] File content matches captured transcripts

### Settings Test
- [ ] Options page opens from extension popup
- [ ] All settings tabs functional (General, Export, History, Privacy)
- [ ] Settings save and persist
- [ ] Session history shows past meetings
- [ ] Clear data functionality works

## 🚀 Ready for Production?

If all tests pass, your extension is ready for Chrome Web Store submission!

### Final Pre-Publication Checklist:
- [ ] All local tests passing
- [ ] No console errors
- [ ] Export functionality working
- [ ] Settings page fully functional  
- [ ] Privacy policy accessible
- [ ] Extension performs well in 30+ minute meetings
- [ ] Multiple Google Meet sessions tested
- [ ] Edge cases handled (network issues, tab switching, etc.)

## 📞 Need Help?

If you encounter issues:
1. **Check Console Logs** - Most issues show up in browser console
2. **Verify Permissions** - Extension needs access to Google Meet pages
3. **Test in Incognito** - Rules out conflicts with other extensions
4. **Try Different Meeting** - Some meetings may have different DOM structure

**Once everything works locally, you're ready to submit to Chrome Web Store!** 🎯

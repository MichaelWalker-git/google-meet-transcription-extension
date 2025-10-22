# 🐛 Debugging Steps - Transcript Capture Issue

## Current Issue
Extension shows "Ready to Capture" but no transcripts are being recorded, even with captions enabled.

## Step 1: Reload Extension with Debug Code
1. **Go to Chrome Extensions:** `chrome://extensions/`
2. **Find your extension** in the list
3. **Click the refresh/reload button** (circular arrow icon)
4. This loads the updated version with debug logging

## Step 2: Test with Debug Logging
1. **Go to Google Meet** and join a meeting
2. **Enable captions** (very important!)
3. **Open browser console:**
   - Press `F12`
   - Click `Console` tab
4. **Look for debug logs** starting with `[DEBUG-TranscriptCapture]`
5. **Speak or wait for someone to speak** in the meeting

## Step 3: Analyze Debug Output

The debug script will show:
- ✅ **DOM ELEMENT CHECK** - Whether our selectors find elements
- 🔍 **ALTERNATIVE SELECTORS** - Other possible transcript containers
- 🎤 **Caption buttons** - Status of caption controls

### What to Look For:

**If you see this in console:**
```
[DEBUG-TranscriptCapture] transcriptElement: { selector: ".nMcdL.bj4p3b", found: 0 }
```
→ **This means Google Meet changed their class names**

**If you see this:**
```
[DEBUG-TranscriptCapture] Alternative found: [role="region"][aria-label*="caption"]
```
→ **This shows the correct selector to use**

## Step 4: Share Debug Results

**Please copy-paste the console output** that starts with `[DEBUG-TranscriptCapture]` so I can:
1. Identify the correct DOM selectors Google Meet is currently using
2. Update the extension to use the right selectors
3. Fix the transcript capture

## Expected Debug Output

You should see logs like:
```
[DEBUG-TranscriptCapture] Page check: { hostname: "meet.google.com", href: "https://...", isGoogleMeet: true }
[DEBUG-TranscriptCapture] === DOM ELEMENT CHECK ===
[DEBUG-TranscriptCapture] transcriptContainer: { selector: ".vNKgIf.UDinHf", found: 1 }
[DEBUG-TranscriptCapture] transcriptElement: { selector: ".nMcdL.bj4p3b", found: 0 }
...
```

## Quick Test Commands

**Run these in the browser console** to manually check:
```javascript
// Check for transcript elements with our current selectors
console.log('Current selectors:');
console.log('Container:', document.querySelectorAll('.vNKgIf.UDinHf'));
console.log('Elements:', document.querySelectorAll('.nMcdL.bj4p3b'));

// Check for any elements with transcript-like content
console.log('All divs with text:', Array.from(document.querySelectorAll('div')).filter(d => d.textContent && d.textContent.length > 20).slice(0, 5));
```

## Common Issues & Solutions

### Issue: No transcript container found
**Cause:** Google Meet updated their DOM structure
**Solution:** Debug logs will show alternative selectors

### Issue: Container found but no transcript elements  
**Cause:** Caption area exists but no captions are being displayed
**Solution:** Make sure captions are actually showing text in the Google Meet UI

### Issue: Captions visible but not captured
**Cause:** Google Meet changed the class names for transcript elements
**Solution:** Debug will show the new class names to use

**Once you run this debug test, share the console output and I can quickly fix the selectors!** 🔧

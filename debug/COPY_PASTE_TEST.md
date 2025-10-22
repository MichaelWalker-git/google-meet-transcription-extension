# 📋 Copy-Paste Console Test

## 🧪 Standalone Transcript Extraction Test

Copy and paste this **entire script** into your Google Meet console (F12 → Console) to test transcript extraction:

```javascript
// === COPY FROM HERE ===
console.log('🧪 TESTING TRANSCRIPT EXTRACTION (Extension Logic)');
console.log('================================================');

// Extension's exact selectors
const selectors = {
  transcriptContainer: '.vNKgIf.UDinHf',
  transcriptElement: '.nMcdL.bj4p3b', 
  speakerName: '.KcIKyf .NWpY1d',
  speakerImage: '.Z6byG.r6DyN',
  transcriptText: '.ygicle.VbkSUe'
};

console.log('1. 🔍 Checking containers...');
const container = document.querySelector(selectors.transcriptContainer);
console.log('Container (.vNKgIf.UDinHf):', !!container ? 'FOUND ✅' : 'NOT FOUND ❌');

if (!container) {
  console.log('💡 Extension fails here - container not found');
  // Try alternatives
  const alt = document.querySelector('[role="region"][aria-label="Captions"]');
  console.log('Alternative container:', !!alt ? 'FOUND ✅' : 'NOT FOUND ❌');
  if (alt) console.log('Use this selector: [role="region"][aria-label="Captions"]');
}

console.log('\n2. 📝 Checking transcript elements...');
const elements = document.querySelectorAll(selectors.transcriptElement);
console.log(`Elements (.nMcdL.bj4p3b): ${elements.length} found`);

if (elements.length === 0) {
  console.log('💡 Extension fails here - no transcript elements');
} else {
  console.log('\n3. 🧪 Testing extraction on each element...');
  
  let successCount = 0;
  Array.from(elements).forEach((el, i) => {
    const speaker = el.querySelector(selectors.speakerName)?.textContent?.trim();
    const text = el.querySelector(selectors.transcriptText)?.textContent?.trim();
    
    if (speaker && text) {
      successCount++;
      const displaySpeaker = speaker === 'You' ? 'You (Current User)' : speaker;
      console.log(`✅ ${i+1}. [${displaySpeaker}]: "${text.substring(0, 60)}..."`);
    } else {
      console.log(`❌ ${i+1}. Failed - Speaker: "${speaker || 'MISSING'}", Text: "${text?.substring(0, 30) || 'MISSING'}..."`);
    }
  });
  
  console.log(`\n📊 RESULTS: ${successCount}/${elements.length} transcripts extracted`);
  
  if (successCount > 0) {
    console.log('🎉 SUCCESS! Extension SHOULD capture these transcripts');
    console.log('If extension popup still shows 0, problem is in:');
    console.log('  - Chrome extension messaging');
    console.log('  - Storage/background script communication');
    console.log('  - Extension not reloaded properly');
  } else {
    console.log('❌ PROBLEM: Elements found but extraction failing');
  }
}

// Quick extension status check
if (window.transcriptCapture) {
  console.log('\n4. 🔧 Extension Status Check:');
  console.log('Extension object exists:', !!window.transcriptCapture);
  console.log('Is initialized:', window.transcriptCapture.isInitialized);
  console.log('Current transcripts:', window.transcriptCapture.transcripts?.length || 0);
  console.log('Participants:', window.transcriptCapture.participants?.size || 0);
} else {
  console.log('\n❌ window.transcriptCapture not found - extension not loaded');
}

console.log('\n✅ Test complete! Check results above.');
// === COPY TO HERE ===
```

## 🎯 What This Test Does

1. **Tests Container Detection** - Checks if `.vNKgIf.UDinHf` exists
2. **Tests Element Detection** - Counts transcript elements (`.nMcdL.bj4p3b`)
3. **Tests Data Extraction** - Tries to extract speaker names and text
4. **Shows Exact Results** - What the extension would capture
5. **Checks Extension Status** - If extension object exists

## 📊 Expected Results

If working correctly, you should see:
```
Container (.vNKgIf.UDinHf): FOUND ✅
Elements (.nMcdL.bj4p3b): 8 found
✅ 1. [You (Current User)]: "Test test. just, You what's going on, dude?..."
✅ 2. [David Ricks]: "She's non-stop. Sorry man...."
RESULTS: 8/8 transcripts extracted
🎉 SUCCESS! Extension SHOULD capture these transcripts
```

## 🔧 Troubleshooting Results

**If Container NOT FOUND:**
- Extension will fail at initialization
- Need to use alternative selector like `[role="region"][aria-label="Captions"]`

**If Elements Found but Extraction Fails:**
- DOM structure changed
- Need to update speaker/text selectors

**If Extraction Works but Extension Shows 0:**
- Problem is in Chrome extension messaging/storage
- Extension not communicating properly with popup

## 🚀 Quick Fix Commands

If test shows success but extension fails, try these:

```javascript
// Force reload extension object
if (window.transcriptCapture) {
  window.transcriptCapture.processTranscripts();
  console.log('Forced processing, transcripts now:', window.transcriptCapture.transcripts.length);
}

// Check extension communication
chrome.runtime.sendMessage({action: 'getActiveSession'}, (response) => {
  console.log('Background response:', response);
});
```

**Run this test and share the results - it will pinpoint exactly where the issue is!**

/**
 * Debug Version of Content Script
 * Enhanced logging to troubleshoot transcript capture issues
 */

// Enhanced debug logging
function debugLog(message, data = null) {
  console.log(`[DEBUG-TranscriptCapture] ${message}`, data || '');
}

// Check if we're on Google Meet
debugLog('Page check', {
  hostname: window.location.hostname,
  href: window.location.href,
  isGoogleMeet: window.location.hostname === 'meet.google.com'
});

// Check for transcript elements
function debugTranscriptElements() {
  const selectors = {
    transcriptContainer: '.vNKgIf.UDinHf',
    transcriptElement: '.nMcdL.bj4p3b',
    speakerName: '.KcIKyf .NWpY1d',
    speakerImage: '.Z6byG.r6DyN',
    transcriptText: '.ygicle.VbkSUe',
    captionsButton: '[aria-label*="captions"], [aria-label*="Captions"]'
  };

  debugLog('=== DOM ELEMENT CHECK ===');
  
  Object.entries(selectors).forEach(([name, selector]) => {
    const elements = document.querySelectorAll(selector);
    debugLog(`${name}`, {
      selector,
      found: elements.length,
      elements: elements.length > 0 ? Array.from(elements).slice(0, 3) : 'None found'
    });
  });

  // Check for alternative selectors that might exist
  debugLog('=== ALTERNATIVE SELECTORS ===');
  
  const altSelectors = [
    '[role="region"][aria-label*="caption" i]',
    '[role="region"][aria-label*="transcript" i]',
    '.captions-container',
    '.transcript-container',
    '[data-transcript]',
    '.live-captions',
    '.realtime-captions'
  ];

  altSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      debugLog(`Alternative found: ${selector}`, {
        count: elements.length,
        elements: Array.from(elements).slice(0, 2)
      });
    }
  });

  // Check caption button status
  const captionButtons = document.querySelectorAll('button[aria-label*="caption" i]');
  debugLog('Caption buttons found', {
    count: captionButtons.length,
    buttons: Array.from(captionButtons).map(btn => ({
      ariaLabel: btn.getAttribute('aria-label'),
      class: btn.className,
      text: btn.textContent?.trim() || 'No text'
    }))
  });

  return elements.length > 0;
}

// Run initial debug check
setTimeout(() => {
  debugLog('Running initial DOM check...');
  debugTranscriptElements();
}, 2000);

// Monitor for DOM changes
const observer = new MutationObserver((mutations) => {
  const transcriptElements = document.querySelectorAll('.nMcdL.bj4p3b');
  if (transcriptElements.length > 0) {
    debugLog('Transcript elements detected!', {
      count: transcriptElements.length,
      newMutations: mutations.length
    });
    
    // Log first few transcript elements
    Array.from(transcriptElements).slice(0, 3).forEach((el, index) => {
      const speakerEl = el.querySelector('.KcIKyf .NWpY1d');
      const textEl = el.querySelector('.ygicle.VbkSUe');
      
      debugLog(`Transcript ${index + 1}`, {
        speaker: speakerEl?.textContent?.trim() || 'No speaker found',
        text: textEl?.textContent?.trim() || 'No text found',
        fullHTML: el.outerHTML.substring(0, 200) + '...'
      });
    });
  }
});

// Start observing the entire document for changes
observer.observe(document.body, {
  childList: true,
  subtree: true,
  characterData: true
});

// Check every 5 seconds
setInterval(() => {
  const transcriptElements = document.querySelectorAll('.nMcdL.bj4p3b');
  debugLog('Periodic check', {
    transcriptElements: transcriptElements.length,
    totalDivs: document.querySelectorAll('div').length,
    pageTitle: document.title
  });
  
  if (transcriptElements.length === 0) {
    debugLog('No transcript elements found, checking DOM structure...');
    debugTranscriptElements();
  }
}, 5000);

debugLog('Debug script loaded and monitoring started');

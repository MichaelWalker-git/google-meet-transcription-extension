/**
 * Google Meet Transcript Capture Content Script
 * Monitors DOM for transcript elements and captures speaker data
 */

class TranscriptCapture {
  constructor() {
    this.isInitialized = false;
    this.observer = null;
    this.sessionId = this.generateSessionId();
    this.transcripts = [];
    this.participants = new Map();
    this.lastProcessedIndex = 0;
    this.isCapturing = false;
    this.processingQueue = [];
    this.debounceTimer = null;
    
    // Selectors based on current Google Meet structure
    this.selectors = {
      transcriptContainer: '.vNKgIf.UDinHf',
      transcriptElement: '.nMcdL.bj4p3b',
      speakerName: '.KcIKyf .NWpY1d',
      speakerImage: '.Z6byG.r6DyN',
      transcriptText: '.ygicle.VbkSUe',
      captionsButton: '[aria-label*="captions"], [aria-label*="Captions"]'
    };

    this.init();
  }

  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }

  async init() {
    if (this.isInitialized) return;
    
    try {
      console.log('[TranscriptCapture] 🚀 Starting initialization...');
      console.log('[TranscriptCapture] Current URL:', window.location.href);
      console.log('[TranscriptCapture] Document ready state:', document.readyState);
      
      // Wait for page to fully load
      if (document.readyState !== 'complete') {
        console.log('[TranscriptCapture] ⏳ Waiting for page to load...');
        await new Promise(resolve => {
          window.addEventListener('load', resolve, { once: true });
        });
        console.log('[TranscriptCapture] ✅ Page loaded');
      }

      console.log('[TranscriptCapture] 🔍 Looking for transcript container...');
      
      // Try multiple container strategies with longer wait
      let container = null;
      const containerStrategies = [
        '.vNKgIf.UDinHf',
        '[role="region"][aria-label="Captions"]',
        '[aria-label*="caption" i]',
        '[role="region"]'
      ];
      
      for (const selector of containerStrategies) {
        try {
          console.log(`[TranscriptCapture] 🔍 Trying container: ${selector}`);
          container = await this.waitForElement(selector, 5000);
          if (container) {
            console.log(`[TranscriptCapture] ✅ Found container with: ${selector}`);
            this.selectors.transcriptContainer = selector;
            break;
          }
        } catch (error) {
          console.log(`[TranscriptCapture] ❌ Container not found: ${selector}`);
          continue;
        }
      }
      
      if (!container) {
        throw new Error('No caption container found - captions may not be enabled');
      }
      
      console.log('[TranscriptCapture] 💾 Setting up storage...');
      await this.setupStorage();
      
      console.log('[TranscriptCapture] 👁️ Setting up observer...');
      this.setupObserver();
      
      console.log('[TranscriptCapture] 📡 Setting up message listener...');
      this.setupMessageListener();
      
      console.log('[TranscriptCapture] 📺 Checking captions status...');
      this.checkCaptionsStatus();
      
      this.isInitialized = true;
      console.log('[TranscriptCapture] 🎉 Initialization complete!');
      this.notifyStatus('initialized');
      
      // Force an initial processing attempt
      console.log('[TranscriptCapture] 🔄 Running initial transcript scan...');
      setTimeout(() => this.processTranscripts(), 1000);
      
    } catch (error) {
      console.error('[TranscriptCapture] ❌ Initialization failed at:', error.message);
      console.error('[TranscriptCapture] Full error:', error);
      this.notifyStatus('error', error.message);
    }
  }

  async waitForElement(selector, timeout = 10000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        console.log(`[TranscriptCapture] Found element immediately: ${selector}`);
        resolve(element);
        return;
      }

      console.log(`[TranscriptCapture] Waiting for element: ${selector}`);
      const observer = new MutationObserver((mutations, obs) => {
        const element = document.querySelector(selector);
        if (element) {
          console.log(`[TranscriptCapture] Element appeared: ${selector}`);
          obs.disconnect();
          resolve(element);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      setTimeout(() => {
        observer.disconnect();
        console.log(`[TranscriptCapture] Timeout waiting for: ${selector}`);
        reject(new Error(`Element ${selector} not found within ${timeout}ms`));
      }, timeout);
    });
  }

  async setupStorage() {
    try {
      const tabId = await this.getTabId();
      this.storageKey = `transcript_${tabId}`;
      
      // Initialize session data
      await chrome.storage.local.set({
        [this.storageKey]: {
          sessionId: this.sessionId,
          startTime: Date.now(),
          meetingUrl: window.location.href,
          transcripts: [],
          participants: []
        }
      });
    } catch (error) {
      console.error('[TranscriptCapture] Storage setup failed:', error);
    }
  }

  async getTabId() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        resolve(response?.tabId || Date.now());
      });
    });
  }

  setupObserver() {
    const container = document.querySelector(this.selectors.transcriptContainer);
    if (!container) {
      console.warn('[TranscriptCapture] Transcript container not found');
      return;
    }

    this.observer = new MutationObserver((mutations) => {
      this.debounceProcessTranscripts();
    });

    this.observer.observe(container, {
      childList: true,
      subtree: true,
      characterData: true
    });

    // Initial scan for existing transcripts
    this.processTranscripts();
    
    console.log('[TranscriptCapture] Observer setup complete');
  }

  debounceProcessTranscripts() {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.processTranscripts();
    }, 300);
  }

  async processTranscripts() {
    if (this.isCapturing) return;
    this.isCapturing = true;

    try {
      const transcriptElements = document.querySelectorAll(this.selectors.transcriptElement);
      console.log(`[TranscriptCapture] Processing ${transcriptElements.length} elements, last processed: ${this.lastProcessedIndex}`);
      
      // Process ALL elements to catch any we missed
      let processedCount = 0;
      
      for (let i = 0; i < transcriptElements.length; i++) {
        const element = transcriptElements[i];
        const transcriptData = this.extractTranscriptData(element);
        if (transcriptData) {
          this.addTranscript(transcriptData);
          processedCount++;
        }
      }

      this.lastProcessedIndex = transcriptElements.length;
      
      console.log(`[TranscriptCapture] Processed ${processedCount} new transcripts, total: ${this.transcripts.length}`);
      
      if (processedCount > 0 || this.transcripts.length > 0) {
        await this.saveTranscripts();
        this.notifyStatus('capturing', { 
          count: this.transcripts.length,
          participants: this.participants.size 
        });
      }
    } catch (error) {
      console.error('[TranscriptCapture] Processing error:', error);
    } finally {
      this.isCapturing = false;
    }
  }

  extractTranscriptData(element) {
    try {
      const speakerNameEl = element.querySelector(this.selectors.speakerName);
      const speakerImageEl = element.querySelector(this.selectors.speakerImage);
      const transcriptTextEl = element.querySelector(this.selectors.transcriptText);

      if (!speakerNameEl || !transcriptTextEl) {
        return null;
      }

      let speakerName = speakerNameEl.textContent.trim();
      const transcriptText = transcriptTextEl.textContent.trim();
      const speakerImageUrl = speakerImageEl ? speakerImageEl.src : null;
      
      // Handle Google Meet showing "You" for current user
      if (speakerName === 'You') {
        speakerName = 'You (Current User)';
      }
      
      if (!speakerName || !transcriptText) {
        console.log('[TranscriptCapture] Missing data:', { 
          speakerName, 
          transcriptText: transcriptText?.substring(0, 50),
          element: element
        });
        return null;
      }

      console.log('[TranscriptCapture] Extracted data:', {
        speaker: speakerName,
        textPreview: transcriptText.substring(0, 50),
        timestamp: new Date().toLocaleTimeString()
      });

      // Generate participant ID
      const participantId = this.generateParticipantId(speakerName);

      // Store participant info
      if (!this.participants.has(participantId)) {
        this.participants.set(participantId, {
          id: participantId,
          name: speakerName,
          imageUrl: speakerImageUrl,
          firstSeen: Date.now()
        });
      }

      return {
        id: this.generateTranscriptId(),
        participantId,
        speakerName,
        text: transcriptText,
        timestamp: Date.now(),
        sequenceNumber: this.transcripts.length + 1
      };
    } catch (error) {
      console.error('[TranscriptCapture] Data extraction error:', error);
      return null;
    }
  }

  generateParticipantId(name) {
    return `participant_${btoa(name).replace(/[^a-zA-Z0-9]/g, '').substring(0, 8)}`;
  }

  generateTranscriptId() {
    return `transcript_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }

  addTranscript(transcriptData) {
    // Check for duplicates based on text content (less strict)
    const isDuplicate = this.transcripts.some(existing => 
      existing.text === transcriptData.text &&
      existing.speakerName === transcriptData.speakerName
    );

    if (!isDuplicate) {
      this.transcripts.push(transcriptData);
      console.log(`[TranscriptCapture] Added transcript #${this.transcripts.length}:`, {
        speaker: transcriptData.speakerName,
        text: transcriptData.text.substring(0, 50) + '...',
        total: this.transcripts.length
      });

      // Save immediately after each transcript to prevent data loss
      if (this.transcripts.length % 5 === 0 || this.transcripts.length === 1) {
        console.log(`[TranscriptCapture] 💾 Auto-saving after ${this.transcripts.length} transcripts...`);
        this.saveTranscripts();
      }
    } else {
      console.log(`[TranscriptCapture] Skipped duplicate transcript`);
    }
  }

  async saveTranscripts() {
    try {
      // Save with multiple keys for redundancy
      const sessionData = {
        sessionId: this.sessionId,
        startTime: Date.now(),
        meetingUrl: window.location.href,
        transcripts: this.transcripts,
        participants: Array.from(this.participants.values()),
        lastSaved: Date.now()
      };

      // Primary storage key (tab-based)
      await chrome.storage.local.set({
        [this.storageKey]: sessionData
      });

      // Secondary storage key (session-based for persistence)
      await chrome.storage.local.set({
        [`session_${this.sessionId}`]: sessionData
      });

      console.log(`[TranscriptCapture] 💾 Saved ${this.transcripts.length} transcripts to storage (keys: ${this.storageKey}, session_${this.sessionId})`);
      
    } catch (error) {
      console.error('[TranscriptCapture] Save error:', error);
    }
  }

  checkCaptionsStatus() {
    const captionButton = document.querySelector(this.selectors.captionsButton);
    if (!captionButton) {
      console.warn('[TranscriptCapture] Captions button not found');
      return;
    }

    const ariaLabel = captionButton.getAttribute('aria-label') || '';
    const isCaptionsEnabled = ariaLabel.toLowerCase().includes('turn off') || 
                             ariaLabel.toLowerCase().includes('disable');

    if (!isCaptionsEnabled) {
      this.notifyStatus('captions_disabled');
    }
  }

  async enableCaptions() {
    try {
      const captionButton = document.querySelector(this.selectors.captionsButton);
      if (captionButton) {
        const ariaLabel = captionButton.getAttribute('aria-label') || '';
        const isCaptionsEnabled = ariaLabel.toLowerCase().includes('turn off');
        
        if (!isCaptionsEnabled) {
          captionButton.click();
          await new Promise(resolve => setTimeout(resolve, 1000));
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('[TranscriptCapture] Enable captions error:', error);
      return false;
    }
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  async handleMessage(message, sendResponse) {
    try {
      switch (message.action) {
        case 'getStatus':
          sendResponse({
            isInitialized: this.isInitialized,
            isCapturing: this.isCapturing,
            transcriptCount: this.transcripts.length,
            participantCount: this.participants.size,
            sessionId: this.sessionId
          });
          break;

        case 'enableCaptions':
          const enabled = await this.enableCaptions();
          sendResponse({ success: enabled });
          break;

        case 'getTranscripts':
          sendResponse({
            transcripts: this.transcripts,
            participants: Array.from(this.participants.values())
          });
          break;

        case 'clearTranscripts':
          this.transcripts = [];
          this.participants.clear();
          this.lastProcessedIndex = 0;
          await this.saveTranscripts();
          sendResponse({ success: true });
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('[TranscriptCapture] Message handling error:', error);
      sendResponse({ error: error.message });
    }
  }

  notifyStatus(status, data = {}) {
    try {
      chrome.runtime.sendMessage({
        action: 'statusUpdate',
        status,
        data,
        sessionId: this.sessionId
      }, (response) => {
        // Handle response or ignore if background script not ready
        if (chrome.runtime.lastError) {
          // Silently ignore - background script may not be ready
          return;
        }
      });
    } catch (error) {
      // Silently ignore communication errors
    }
  }

  destroy() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    
    clearTimeout(this.debounceTimer);
    this.isInitialized = false;
    
    console.log('[TranscriptCapture] Destroyed');
  }
}

// Handle page visibility changes
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    // Page is now hidden
    if (window.transcriptCapture) {
      window.transcriptCapture.notifyStatus('paused');
    }
  } else {
    // Page is now visible
    if (window.transcriptCapture) {
      window.transcriptCapture.notifyStatus('resumed');
    }
  }
});

// Handle page unload - CRITICAL: Save data before leaving
window.addEventListener('beforeunload', () => {
  if (window.transcriptCapture && window.transcriptCapture.transcripts.length > 0) {
    console.log('[TranscriptCapture] 🚨 Page unloading - saving transcripts...');
    // Synchronous save attempt
    window.transcriptCapture.saveTranscripts();
  }
  if (window.transcriptCapture) {
    window.transcriptCapture.destroy();
  }
});

// Also save on page visibility change
document.addEventListener('visibilitychange', () => {
  if (document.hidden && window.transcriptCapture && window.transcriptCapture.transcripts.length > 0) {
    console.log('[TranscriptCapture] 📱 Tab hidden - saving transcripts...');
    window.transcriptCapture.saveTranscripts();
  }
});

// Initialize transcript capture
if (window.location.hostname === 'meet.google.com') {
  window.transcriptCapture = new TranscriptCapture();
}

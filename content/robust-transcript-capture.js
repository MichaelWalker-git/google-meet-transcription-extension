/**
 * Robust Google Meet Transcript Capture
 * Uses semantic selectors and adaptive detection instead of fragile class names
 */

class RobustTranscriptCapture {
  constructor() {
    this.isInitialized = false;
    this.observer = null;
    this.sessionId = this.generateSessionId();
    this.transcripts = [];
    this.participants = new Map();
    this.isCapturing = false;
    this.debounceTimer = null;
    
    // Robust selectors - semantic attributes instead of class names
    this.selectorStrategies = [
      {
        name: 'aria-label-captions',
        container: '[role="region"][aria-label*="caption" i]',
        transcriptElements: 'div[data-message-id], div[data-transcript-id]'
      },
      {
        name: 'aria-label-transcript', 
        container: '[role="region"][aria-label*="transcript" i]',
        transcriptElements: 'div'
      },
      {
        name: 'semantic-structure',
        container: '[role="log"], [role="region"]',
        transcriptElements: 'div:has(img[alt*="avatar" i], img[src*="googleusercontent.com"])'
      },
      {
        name: 'content-based',
        container: 'div',
        transcriptElements: 'div'
      }
    ];
    
    this.currentStrategy = null;
    this.init();
  }

  async init() {
    if (this.isInitialized) return;
    
    try {
      debugLog('[Robust] Starting initialization...');
      
      // Wait for page to be ready
      await this.waitForPageReady();
      
      // Find the best working selector strategy
      this.currentStrategy = await this.discoverWorkingSelectors();
      
      if (!this.currentStrategy) {
        throw new Error('No working transcript selectors found');
      }

      debugLog('[Robust] Using strategy:', this.currentStrategy.name);
      
      await this.setupStorage();
      this.setupObserver();
      this.setupMessageListener();
      this.checkCaptionsStatus();
      
      this.isInitialized = true;
      this.notifyStatus('initialized');
      
      debugLog('[Robust] Initialization complete');
    } catch (error) {
      console.error('[Robust] Initialization failed:', error);
      this.notifyStatus('error', error.message);
    }
  }

  async waitForPageReady() {
    // Wait for DOM to be ready
    if (document.readyState !== 'complete') {
      await new Promise(resolve => {
        window.addEventListener('load', resolve, { once: true });
      });
    }

    // Wait for Google Meet UI to load (look for common elements)
    const commonElements = [
      '[data-allocation-index]', // Google Meet uses this
      '[jscontroller]',          // Google common attribute
      '[role="button"]'          // Standard buttons
    ];

    for (const selector of commonElements) {
      try {
        await this.waitForElement(selector, 5000);
        break;
      } catch (error) {
        continue;
      }
    }

    // Additional delay for dynamic content
    await new Promise(resolve => setTimeout(resolve, 2000));
  }

  async discoverWorkingSelectors() {
    debugLog('[Robust] Discovering working selectors...');

    for (const strategy of this.selectorStrategies) {
      try {
        const result = await this.testSelectorStrategy(strategy);
        if (result.isWorking) {
          debugLog(`[Robust] Strategy "${strategy.name}" works!`, result);
          return { ...strategy, ...result };
        } else {
          debugLog(`[Robust] Strategy "${strategy.name}" failed:`, result);
        }
      } catch (error) {
        debugLog(`[Robust] Strategy "${strategy.name}" error:`, error.message);
      }
    }

    return null;
  }

  async testSelectorStrategy(strategy) {
    const containers = document.querySelectorAll(strategy.container);
    debugLog(`[Robust] Testing containers for "${strategy.name}":`, {
      selector: strategy.container,
      found: containers.length
    });

    for (const container of containers) {
      // Check if this container has transcript-like content
      const hasTranscriptContent = this.detectTranscriptContent(container);
      
      if (hasTranscriptContent) {
        const transcriptElements = this.findTranscriptElements(container, strategy);
        
        if (transcriptElements.length > 0) {
          return {
            isWorking: true,
            container,
            transcriptElements,
            containerSelector: strategy.container,
            strategy: strategy.name
          };
        }
      }
    }

    return { isWorking: false, reason: 'No transcript content found' };
  }

  detectTranscriptContent(container) {
    // Look for signs this container has captions/transcripts
    const indicators = [
      // Aria labels that suggest captions/transcripts
      container.getAttribute('aria-label')?.toLowerCase().includes('caption'),
      container.getAttribute('aria-label')?.toLowerCase().includes('transcript'),
      
      // Look for speaker-like content (images + text patterns)
      container.querySelector('img[src*="googleusercontent.com"]') && 
      container.querySelector('div').textContent.length > 10,
      
      // Look for time-like patterns
      /\d{1,2}:\d{2}/.test(container.textContent),
      
      // Look for typical meeting language patterns
      /said|says|speaking|microphone|muted/.test(container.textContent.toLowerCase())
    ];

    return indicators.some(Boolean);
  }

  findTranscriptElements(container, strategy) {
    // Use multiple methods to find transcript elements
    const methods = [
      // Method 1: Direct query with strategy selector
      () => container.querySelectorAll(strategy.transcriptElements),
      
      // Method 2: Look for divs with both images and substantial text
      () => this.findElementsWithSpeakerPattern(container),
      
      // Method 3: Find elements with speaker-like content
      () => this.findElementsWithTextContent(container),
      
      // Method 4: Hierarchical search for nested structures
      () => this.findNestedTranscriptStructures(container)
    ];

    for (const method of methods) {
      try {
        const elements = method();
        if (elements.length > 0) {
          debugLog('[Robust] Found transcript elements using method', {
            method: method.name,
            count: elements.length
          });
          return elements;
        }
      } catch (error) {
        debugLog('[Robust] Method failed:', error.message);
      }
    }

    return [];
  }

  findElementsWithSpeakerPattern(container) {
    // Find divs that contain both an image (avatar) and text content
    const candidates = container.querySelectorAll('div');
    const validElements = [];

    for (const div of candidates) {
      const hasAvatar = div.querySelector('img[src*="googleusercontent.com"], img[alt*="avatar" i]');
      const hasText = div.textContent && div.textContent.trim().length > 10;
      const hasNestedDivs = div.querySelectorAll('div').length > 2;

      if (hasAvatar && hasText && hasNestedDivs) {
        validElements.push(div);
      }
    }

    return validElements;
  }

  findElementsWithTextContent(container) {
    // Look for divs with significant text content that aren't buttons or controls
    const candidates = container.querySelectorAll('div');
    const validElements = [];

    for (const div of candidates) {
      const text = div.textContent?.trim() || '';
      
      // Skip if too short, or looks like UI controls
      if (text.length < 10) continue;
      if (/^(join|leave|mute|unmute|settings|options)$/i.test(text)) continue;
      
      // Look for patterns that suggest this is a transcript
      const hasPersonLikeText = /^[A-Z][a-z]+\s+[A-Z][a-z]+/.test(text); // "John Doe..."
      const hasSpokenContent = text.length > 30; // Substantial content
      const hasNoUIText = !/button|click|settings|menu/i.test(text);

      if ((hasPersonLikeText || hasSpokenContent) && hasNoUIText) {
        validElements.push(div);
      }
    }

    return validElements;
  }

  findNestedTranscriptStructures(container) {
    // Look for nested div structures that might contain transcripts
    const structures = container.querySelectorAll('div > div > div');
    const validElements = [];

    for (const structure of structures) {
      const parent = structure.parentElement?.parentElement;
      if (!parent) continue;

      // Check if this structure has transcript-like properties
      const hasImage = parent.querySelector('img');
      const hasMultipleTextDivs = parent.querySelectorAll('div').length >= 3;
      const hasSubstantialText = parent.textContent?.trim().length > 20;

      if (hasImage && hasMultipleTextDivs && hasSubstantialText) {
        validElements.push(parent);
      }
    }

    return validElements;
  }

  extractTranscriptDataRobust(element) {
    try {
      // Use multiple strategies to extract speaker and text
      const speakerStrategies = [
        // Strategy 1: Look for text near images
        () => this.findTextNearImages(element),
        
        // Strategy 2: Look for bold or emphasized text (speaker names often bold)
        () => this.findEmphasizedText(element),
        
        // Strategy 3: Look for short text elements (speaker names usually short)
        () => this.findShortTextElements(element),
        
        // Strategy 4: Use positional heuristics
        () => this.findSpeakerByPosition(element)
      ];

      const textStrategies = [
        // Strategy 1: Find longest text content
        () => this.findLongestText(element),
        
        // Strategy 2: Find text in specific structural patterns
        () => this.findTextByStructure(element),
        
        // Strategy 3: Find text that's not near images (content vs speaker)
        () => this.findContentText(element)
      ];

      let speakerName = null;
      let speakerImageUrl = null;
      let transcriptText = null;

      // Try each speaker extraction strategy
      for (const strategy of speakerStrategies) {
        const result = strategy();
        if (result.speaker) {
          speakerName = result.speaker;
          speakerImageUrl = result.imageUrl;
          break;
        }
      }

      // Try each text extraction strategy
      for (const strategy of textStrategies) {
        const result = strategy();
        if (result && result.length > 10) {
          transcriptText = result;
          break;
        }
      }

      if (!speakerName || !transcriptText) {
        return null;
      }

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
      console.error('[Robust] Data extraction error:', error);
      return null;
    }
  }

  findTextNearImages(element) {
    const images = element.querySelectorAll('img');
    
    for (const img of images) {
      const parent = img.closest('div');
      if (!parent) continue;

      // Look for text elements near this image
      const textElements = parent.querySelectorAll('*');
      for (const textEl of textElements) {
        const text = textEl.textContent?.trim();
        if (text && text.length < 50 && text.length > 2) { // Speaker names are typically short
          return {
            speaker: text,
            imageUrl: img.src
          };
        }
      }
    }

    return {};
  }

  findEmphasizedText(element) {
    // Look for bold, strong, or emphasized text (speakers often emphasized)
    const emphasizedElements = element.querySelectorAll('b, strong, [style*="font-weight"], [style*="bold"]');
    
    for (const el of emphasizedElements) {
      const text = el.textContent?.trim();
      if (text && text.length < 50 && text.length > 2) {
        return { speaker: text };
      }
    }

    return {};
  }

  findShortTextElements(element) {
    // Speaker names are typically shorter than transcript content
    const allTextElements = element.querySelectorAll('*');
    const shortTexts = [];

    for (const el of allTextElements) {
      const text = el.textContent?.trim();
      if (text && text.length > 2 && text.length < 50 && !text.includes(' ')) {
        shortTexts.push({ element: el, text, length: text.length });
      }
    }

    // Sort by length and return shortest (likely speaker name)
    shortTexts.sort((a, b) => a.length - b.length);
    return shortTexts.length > 0 ? { speaker: shortTexts[0].text } : {};
  }

  findSpeakerByPosition(element) {
    // Speakers are often in the first part of the transcript element
    const firstDiv = element.querySelector('div');
    if (!firstDiv) return {};

    const text = firstDiv.textContent?.trim();
    if (text && text.length < 50) {
      return { speaker: text };
    }

    return {};
  }

  findLongestText(element) {
    // Transcript content is usually the longest text in the element
    const textElements = element.querySelectorAll('*');
    let longestText = '';

    for (const el of textElements) {
      const text = el.textContent?.trim();
      if (text && text.length > longestText.length) {
        longestText = text;
      }
    }

    return longestText;
  }

  findTextByStructure(element) {
    // Look for text in common structural patterns
    const patterns = [
      'div:last-child', // Often transcript is in last div
      'div > div:last-child',
      '[role="text"]',
      'p, span'
    ];

    for (const pattern of patterns) {
      const textElement = element.querySelector(pattern);
      if (textElement) {
        const text = textElement.textContent?.trim();
        if (text && text.length > 10) {
          return text;
        }
      }
    }

    return null;
  }

  findContentText(element) {
    // Find text that's not immediately next to images (content vs speaker)
    const allDivs = element.querySelectorAll('div');
    
    for (const div of allDivs) {
      const hasNearbyImage = div.querySelector('img') || 
                            div.previousElementSibling?.querySelector('img') ||
                            div.nextElementSibling?.querySelector('img');
                            
      if (!hasNearbyImage) {
        const text = div.textContent?.trim();
        if (text && text.length > 15) {
          return text;
        }
      }
    }

    return null;
  }

  setupObserver() {
    if (!this.currentStrategy?.container) return;

    // Observe the container we identified as working
    this.observer = new MutationObserver((mutations) => {
      this.debounceProcessTranscripts();
    });

    this.observer.observe(this.currentStrategy.container, {
      childList: true,
      subtree: true,
      characterData: true
    });

    // Initial scan
    this.processTranscripts();
    
    debugLog('[Robust] Observer setup complete for container:', this.currentStrategy.containerSelector);
  }

  async processTranscripts() {
    if (this.isCapturing || !this.currentStrategy) return;
    this.isCapturing = true;

    try {
      const transcriptElements = this.currentStrategy.transcriptElements;
      
      for (const element of transcriptElements) {
        const transcriptData = this.extractTranscriptDataRobust(element);
        if (transcriptData) {
          this.addTranscript(transcriptData);
        }
      }

      if (transcriptElements.length > 0) {
        await this.saveTranscripts();
        this.notifyStatus('capturing', { 
          count: this.transcripts.length,
          participants: this.participants.size 
        });
      }
    } catch (error) {
      console.error('[Robust] Processing error:', error);
    } finally {
      this.isCapturing = false;
    }
  }

  debounceProcessTranscripts() {
    clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.processTranscripts();
    }, 500);
  }

  checkCaptionsStatus() {
    // Use semantic selectors for caption buttons
    const captionSelectors = [
      'button[aria-label*="caption" i]',
      'button[aria-label*="subtitle" i]',
      'button[data-tooltip*="caption" i]',
      'button[title*="caption" i]',
      '[role="button"][aria-label*="caption" i]'
    ];

    let captionButton = null;
    for (const selector of captionSelectors) {
      captionButton = document.querySelector(selector);
      if (captionButton) break;
    }

    if (!captionButton) {
      debugLog('[Robust] No caption button found');
      return;
    }

    const ariaLabel = captionButton.getAttribute('aria-label') || '';
    const isCaptionsEnabled = ariaLabel.toLowerCase().includes('turn off') || 
                             ariaLabel.toLowerCase().includes('disable');

    debugLog('[Robust] Caption status:', {
      button: captionButton,
      ariaLabel,
      enabled: isCaptionsEnabled
    });

    if (!isCaptionsEnabled) {
      this.notifyStatus('captions_disabled');
    }
  }

  // Inherit other methods from original TranscriptCapture class
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }

  generateTranscriptId() {
    return `transcript_${Date.now()}_${Math.random().toString(36).substring(7)}`;
  }

  generateParticipantId(name) {
    return `participant_${btoa(name).replace(/[^a-zA-Z0-9]/g, '').substring(0, 8)}`;
  }

  addTranscript(transcriptData) {
    // Check for duplicates
    const isDuplicate = this.transcripts.some(existing => 
      existing.speakerName === transcriptData.speakerName &&
      existing.text === transcriptData.text &&
      Math.abs(existing.timestamp - transcriptData.timestamp) < 5000
    );

    if (!isDuplicate) {
      this.transcripts.push(transcriptData);
      debugLog('[Robust] Added transcript:', {
        speaker: transcriptData.speakerName,
        textLength: transcriptData.text.length,
        total: this.transcripts.length
      });
    }
  }

  async saveTranscripts() {
    try {
      const tabId = await this.getTabId();
      const storageKey = `transcript_${tabId}`;
      
      await chrome.storage.local.set({
        [storageKey]: {
          sessionId: this.sessionId,
          startTime: Date.now(),
          meetingUrl: window.location.href,
          transcripts: this.transcripts,
          participants: Array.from(this.participants.values())
        }
      });
    } catch (error) {
      console.error('[Robust] Save error:', error);
    }
  }

  async getTabId() {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: 'getTabId' }, (response) => {
        resolve(response?.tabId || Date.now());
      });
    });
  }

  notifyStatus(status, data = {}) {
    chrome.runtime.sendMessage({
      action: 'statusUpdate',
      status,
      data,
      sessionId: this.sessionId
    }).catch(() => {
      // Background script might not be ready
    });
  }

  async waitForElement(selector, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const element = document.querySelector(selector);
      if (element) {
        resolve(element);
        return;
      }

      const observer = new MutationObserver((mutations, obs) => {
        const element = document.querySelector(selector);
        if (element) {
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
        reject(new Error(`Element ${selector} not found within ${timeout}ms`));
      }, timeout);
    });
  }

  setupMessageListener() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sendResponse);
      return true;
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
            sessionId: this.sessionId,
            strategy: this.currentStrategy?.name || 'none'
          });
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
          await this.saveTranscripts();
          sendResponse({ success: true });
          break;

        case 'rediscover':
          // Force rediscovery of selectors
          this.currentStrategy = await this.discoverWorkingSelectors();
          if (this.currentStrategy) {
            this.setupObserver();
            sendResponse({ success: true, strategy: this.currentStrategy.name });
          } else {
            sendResponse({ success: false, error: 'No working selectors found' });
          }
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('[Robust] Message handling error:', error);
      sendResponse({ error: error.message });
    }
  }
}

// Enhanced debug logging function
function debugLog(message, data) {
  console.log(`%c${message}`, 'color: #1976d2; font-weight: bold;', data || '');
}

// Initialize robust transcript capture
if (window.location.hostname === 'meet.google.com') {
  debugLog('[Robust] Initializing robust transcript capture...');
  window.robustTranscriptCapture = new RobustTranscriptCapture();
}

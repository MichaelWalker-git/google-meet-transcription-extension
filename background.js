/**
 * Background Service Worker for Google Meet Transcript Extension
 * Handles storage, messaging, and extension lifecycle
 */

class BackgroundService {
  constructor() {
    this.activeSessions = new Map();
    this.tabStates = new Map();
    
    this.init();
  }

  init() {
    this.setupMessageHandling();
    this.setupTabHandling();
    this.setupStorageHandling();
    this.setupBadgeHandling();
    
    console.log('[Background] Service initialized');
  }

  setupMessageHandling() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  async handleMessage(message, sender, sendResponse) {
    try {
      const tabId = sender.tab?.id;
      
      switch (message.action) {
        case 'getTabId':
          sendResponse({ tabId });
          break;

        case 'statusUpdate':
          await this.handleStatusUpdate(message, tabId);
          sendResponse({ success: true });
          break;

        case 'getActiveSession':
          const session = await this.getActiveSession(tabId);
          sendResponse(session);
          break;

        case 'getAllSessions':
          const sessions = await this.getAllSessions();
          sendResponse(sessions);
          break;

        case 'exportTranscripts':
          const exportResult = await this.exportTranscripts(message.data);
          sendResponse(exportResult);
          break;

        case 'deleteSession':
          const deleteResult = await this.deleteSession(message.sessionId);
          sendResponse(deleteResult);
          break;

        case 'getSettings':
          const settings = await this.getSettings();
          sendResponse(settings);
          break;

        case 'saveSettings':
          const saveResult = await this.saveSettings(message.settings);
          sendResponse(saveResult);
          break;

        default:
          sendResponse({ error: 'Unknown action' });
      }
    } catch (error) {
      console.error('[Background] Message handling error:', error);
      sendResponse({ error: error.message });
    }
  }

  async handleStatusUpdate(message, tabId) {
    if (!tabId) return;

    const { status, data, sessionId } = message;
    
    // Update tab state
    this.tabStates.set(tabId, {
      status,
      data,
      sessionId,
      lastUpdate: Date.now()
    });

    // Update badge based on status
    await this.updateBadge(tabId, status, data);

    // Handle specific status updates
    switch (status) {
      case 'initialized':
        this.activeSessions.set(sessionId, {
          sessionId,
          tabId,
          startTime: Date.now(),
          status: 'active'
        });
        break;

      case 'capturing':
        if (data?.count) {
          await this.updateSessionStats(sessionId, data);
        }
        break;

      case 'error':
        console.error(`[Background] Tab ${tabId} error:`, data);
        break;

      case 'paused':
        await this.updateSessionStatus(sessionId, 'paused');
        break;

      case 'resumed':
        await this.updateSessionStatus(sessionId, 'active');
        break;
    }
  }

  async updateBadge(tabId, status, data = {}) {
    try {
      let badgeText = '';
      let badgeColor = '#4285F4'; // Google Blue

      switch (status) {
        case 'capturing':
          badgeText = data.count ? data.count.toString() : '•';
          badgeColor = '#34A853'; // Green
          break;
        case 'paused':
          badgeText = '⏸';
          badgeColor = '#FBBC04'; // Yellow
          break;
        case 'error':
          badgeText = '!';
          badgeColor = '#EA4335'; // Red
          break;
        case 'captions_disabled':
          badgeText = '?';
          badgeColor = '#FF9800'; // Orange
          break;
      }

      await chrome.action.setBadgeText({ text: badgeText, tabId });
      await chrome.action.setBadgeBackgroundColor({ color: badgeColor, tabId });
    } catch (error) {
      console.error('[Background] Badge update error:', error);
    }
  }

  async updateSessionStats(sessionId, stats) {
    try {
      const session = this.activeSessions.get(sessionId);
      if (session) {
        session.transcriptCount = stats.count;
        session.participantCount = stats.participants;
        session.lastActivity = Date.now();
      }
    } catch (error) {
      console.error('[Background] Session stats update error:', error);
    }
  }

  async updateSessionStatus(sessionId, status) {
    try {
      const session = this.activeSessions.get(sessionId);
      if (session) {
        session.status = status;
        session.lastActivity = Date.now();
      }
    } catch (error) {
      console.error('[Background] Session status update error:', error);
    }
  }

  setupTabHandling() {
    // Clean up when tabs are closed
    chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
      this.cleanupTab(tabId);
    });

    // Handle tab updates (URL changes, etc.)
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      if (changeInfo.status === 'complete' && tab.url) {
        this.handleTabUpdate(tabId, tab);
      }
    });

    // Handle tab activation
    chrome.tabs.onActivated.addListener((activeInfo) => {
      this.handleTabActivation(activeInfo.tabId);
    });
  }

  async cleanupTab(tabId) {
    try {
      // Remove tab state
      this.tabStates.delete(tabId);

      // Find and cleanup associated sessions
      for (const [sessionId, session] of this.activeSessions.entries()) {
        if (session.tabId === tabId) {
          session.status = 'ended';
          session.endTime = Date.now();
          
          // Keep session in storage for history, but remove from active sessions
          this.activeSessions.delete(sessionId);
        }
      }

      console.log(`[Background] Cleaned up tab ${tabId}`);
    } catch (error) {
      console.error('[Background] Tab cleanup error:', error);
    }
  }

  async handleTabUpdate(tabId, tab) {
    try {
      if (tab.url && tab.url.includes('meet.google.com')) {
        // Reset badge for Meet tabs
        await chrome.action.setBadgeText({ text: '', tabId });
      }
    } catch (error) {
      console.error('[Background] Tab update handling error:', error);
    }
  }

  async handleTabActivation(tabId) {
    try {
      // Update badge for active tab
      const tabState = this.tabStates.get(tabId);
      if (tabState) {
        await this.updateBadge(tabId, tabState.status, tabState.data);
      }
    } catch (error) {
      console.error('[Background] Tab activation handling error:', error);
    }
  }

  setupStorageHandling() {
    // Handle storage changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'local') {
        this.handleStorageChange(changes);
      }
    });
  }

  handleStorageChange(changes) {
    // Monitor storage usage and clean up if needed
    for (const key in changes) {
      if (key.startsWith('transcript_')) {
        const newValue = changes[key].newValue;
        if (newValue && newValue.transcripts) {
          console.log(`[Background] Transcript storage updated: ${key}, count: ${newValue.transcripts.length}`);
        }
      }
    }
  }

  setupBadgeHandling() {
    // Initialize badge
    chrome.action.setBadgeText({ text: '' });
  }

  async getActiveSession(tabId) {
    try {
      if (!tabId) return null;

      // Find session for this tab
      for (const [sessionId, session] of this.activeSessions.entries()) {
        if (session.tabId === tabId) {
          // Get full session data from storage
          const storageKey = `transcript_${tabId}`;
          const result = await chrome.storage.local.get([storageKey]);
          return result[storageKey] || null;
        }
      }

      return null;
    } catch (error) {
      console.error('[Background] Get active session error:', error);
      return null;
    }
  }

  async getAllSessions() {
    try {
      const result = await chrome.storage.local.get(null);
      const sessions = [];

      for (const [key, value] of Object.entries(result)) {
        if (key.startsWith('transcript_') && value.sessionId) {
          const isActive = this.activeSessions.has(value.sessionId);
          sessions.push({
            ...value,
            storageKey: key,
            isActive,
            duration: isActive ? Date.now() - value.startTime : null
          });
        }
      }

      // Sort by start time, newest first
      sessions.sort((a, b) => b.startTime - a.startTime);

      return { sessions };
    } catch (error) {
      console.error('[Background] Get all sessions error:', error);
      return { sessions: [], error: error.message };
    }
  }

  async exportTranscripts(exportData) {
    try {
      const { transcripts, participants, format = 'txt', sessionId } = exportData;
      
      let content;
      let filename;
      let mimeType;

      switch (format) {
        case 'txt':
          content = this.formatAsText(transcripts, participants);
          filename = `transcript_${sessionId}_${Date.now()}.txt`;
          mimeType = 'text/plain';
          break;

        case 'json':
          content = JSON.stringify({
            sessionId,
            exportTime: Date.now(),
            transcripts,
            participants
          }, null, 2);
          filename = `transcript_${sessionId}_${Date.now()}.json`;
          mimeType = 'application/json';
          break;

        case 'csv':
          content = this.formatAsCSV(transcripts, participants);
          filename = `transcript_${sessionId}_${Date.now()}.csv`;
          mimeType = 'text/csv';
          break;

        default:
          throw new Error('Unsupported export format');
      }

      // Create blob and download
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);

      await chrome.downloads.download({
        url: url,
        filename: filename,
        saveAs: true
      });

      return { success: true, filename };
    } catch (error) {
      console.error('[Background] Export error:', error);
      return { success: false, error: error.message };
    }
  }

  formatAsText(transcripts, participants) {
    const participantMap = new Map(participants.map(p => [p.id, p]));
    
    let content = 'Google Meet Transcript\n';
    content += '='.repeat(50) + '\n\n';
    content += `Exported: ${new Date().toLocaleString()}\n`;
    content += `Total Lines: ${transcripts.length}\n`;
    content += `Participants: ${participants.length}\n\n`;

    // Participants list
    content += 'Participants:\n';
    participants.forEach(p => {
      content += `• ${p.name}\n`;
    });
    content += '\n' + '-'.repeat(50) + '\n\n';

    // Transcripts
    transcripts.forEach((transcript, index) => {
      const time = new Date(transcript.timestamp).toLocaleTimeString();
      content += `[${time}] ${transcript.speakerName}: ${transcript.text}\n\n`;
    });

    return content;
  }

  formatAsCSV(transcripts, participants) {
    const headers = ['Timestamp', 'Time', 'Speaker', 'Text', 'Participant ID', 'Sequence'];
    let content = headers.join(',') + '\n';

    transcripts.forEach(transcript => {
      const timestamp = transcript.timestamp;
      const time = new Date(timestamp).toLocaleTimeString();
      const row = [
        timestamp,
        `"${time}"`,
        `"${transcript.speakerName}"`,
        `"${transcript.text.replace(/"/g, '""')}"`,
        transcript.participantId,
        transcript.sequenceNumber
      ];
      content += row.join(',') + '\n';
    });

    return content;
  }

  async deleteSession(sessionId) {
    try {
      // Find storage key for session
      const result = await chrome.storage.local.get(null);
      let storageKey = null;

      for (const [key, value] of Object.entries(result)) {
        if (key.startsWith('transcript_') && value.sessionId === sessionId) {
          storageKey = key;
          break;
        }
      }

      if (storageKey) {
        await chrome.storage.local.remove([storageKey]);
        this.activeSessions.delete(sessionId);
        return { success: true };
      }

      return { success: false, error: 'Session not found' };
    } catch (error) {
      console.error('[Background] Delete session error:', error);
      return { success: false, error: error.message };
    }
  }

  async getSettings() {
    try {
      const result = await chrome.storage.local.get(['settings']);
      return result.settings || {
        autoEnableCaptions: true,
        exportFormat: 'txt',
        autoSave: true,
        retentionDays: 30,
        analytics: false
      };
    } catch (error) {
      console.error('[Background] Get settings error:', error);
      return {};
    }
  }

  async saveSettings(settings) {
    try {
      await chrome.storage.local.set({ settings });
      return { success: true };
    } catch (error) {
      console.error('[Background] Save settings error:', error);
      return { success: false, error: error.message };
    }
  }
}

// Initialize background service
const backgroundService = new BackgroundService();

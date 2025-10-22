/**
 * Google Meet Transcript Extension Popup JavaScript
 * Handles UI interactions and communication with background/content scripts
 */

class PopupManager {
  constructor() {
    this.currentSession = null;
    this.updateInterval = null;
    this.isExportOptionsVisible = false;
    
    this.init();
  }

  async init() {
    this.setupEventListeners();
    await this.loadInitialData();
    this.startStatusUpdates();
  }

  setupEventListeners() {
    // Settings button
    document.getElementById('settings-btn').addEventListener('click', () => {
      this.openSettings();
    });

    // Enable captions button
    document.getElementById('enable-captions-btn').addEventListener('click', () => {
      this.enableCaptions();
    });

    // Refresh button
    document.getElementById('refresh-btn').addEventListener('click', () => {
      this.refreshData();
    });

    // Export button
    document.getElementById('export-btn').addEventListener('click', () => {
      this.toggleExportOptions();
    });

    // Clear button
    document.getElementById('clear-btn').addEventListener('click', () => {
      this.clearTranscripts();
    });

    // Export format buttons
    document.querySelectorAll('.export-format-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const format = e.currentTarget.dataset.format;
        this.exportTranscripts(format);
      });
    });

    // Footer links
    document.getElementById('history-btn').addEventListener('click', () => {
      this.openHistory();
    });

    document.getElementById('help-btn').addEventListener('click', () => {
      this.openHelp();
    });

    // Click outside to close export options
    document.addEventListener('click', (e) => {
      const exportBtn = document.getElementById('export-btn');
      const exportOptions = document.getElementById('export-options');
      
      if (this.isExportOptionsVisible && 
          !exportBtn.contains(e.target) && 
          !exportOptions.contains(e.target)) {
        this.hideExportOptions();
      }
    });
  }

  async loadInitialData() {
    try {
      this.showLoading();
      
      // Get current tab info
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      if (!tab || !tab.url?.includes('meet.google.com')) {
        this.showError('Not on Google Meet', 'Please navigate to a Google Meet session');
        return;
      }

      console.log('[Popup] On Google Meet tab:', tab.url);

      // Wait a moment for content script to initialize
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Try to get status from content script first
      const contentStatus = await this.sendTabMessage({ action: 'getStatus' });
      
      if (contentStatus && !contentStatus.error) {
        console.log('[Popup] Content script status:', contentStatus);
        this.updateStatus(contentStatus);
        
        // Get session data from background
        const session = await this.sendMessage({ action: 'getActiveSession' });
        if (session) {
          this.currentSession = session;
          this.updateUI();
        }
      } else {
        console.log('[Popup] Content script not responding:', contentStatus);
        this.showStatus('initializing', 'Initializing...', 'Setting up transcript capture');
        
        // Retry after delay
        setTimeout(() => this.refreshData(), 2000);
      }
      
    } catch (error) {
      console.error('[Popup] Initial load error:', error);
      this.showError('Connection Error', 'Failed to connect to extension');
    } finally {
      this.hideLoading();
    }
  }

  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        resolve(response);
      });
    });
  }

  async sendTabMessage(message) {
    return new Promise(async (resolve) => {
      try {
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
        if (!tab?.id) {
          resolve({ error: 'No active tab' });
          return;
        }

        chrome.tabs.sendMessage(tab.id, message, (response) => {
          if (chrome.runtime.lastError) {
            console.log('[Popup] Content script not ready:', chrome.runtime.lastError.message);
            resolve({ error: 'Content script not ready' });
          } else {
            resolve(response);
          }
        });
      } catch (error) {
        console.error('[Popup] Tab message error:', error);
        resolve({ error: error.message });
      }
    });
  }

  startStatusUpdates() {
    // Update every 2 seconds
    this.updateInterval = setInterval(() => {
      this.refreshData();
    }, 2000);

    // Also listen for storage changes
    chrome.storage.onChanged.addListener((changes) => {
      this.handleStorageChange(changes);
    });
  }

  async refreshData() {
    try {
      const session = await this.sendMessage({ action: 'getActiveSession' });
      if (session) {
        this.currentSession = session;
        this.updateUI();
      }

      // Also get content script status
      const status = await this.sendTabMessage({ action: 'getStatus' });
      if (status && !status.error) {
        this.updateStatus(status);
      }
    } catch (error) {
      console.error('[Popup] Refresh error:', error);
    }
  }

  updateUI() {
    if (!this.currentSession) return;

    const { transcripts = [], participants = [], startTime, sessionId } = this.currentSession;

    // Update stats
    document.getElementById('transcript-count').textContent = transcripts.length;
    document.getElementById('participant-count').textContent = participants.length;
    
    // Update duration
    if (startTime) {
      const duration = this.formatDuration(Date.now() - startTime);
      document.getElementById('session-duration').textContent = duration;
    }

    // Update session ID
    if (sessionId) {
      document.getElementById('session-id').textContent = sessionId.split('_')[1] || '';
    }

    // Update transcript preview
    this.updateTranscriptPreview(transcripts);

    // Update button states
    const hasTranscripts = transcripts.length > 0;
    document.getElementById('export-btn').disabled = !hasTranscripts;
    document.getElementById('clear-btn').disabled = !hasTranscripts;

    // Update status
    if (hasTranscripts) {
      this.showStatus('capturing', 'Capturing Transcripts', `${transcripts.length} lines captured`);
    }
  }

  updateStatus(status) {
    const { isInitialized, isCapturing, transcriptCount, participantCount } = status;

    if (!isInitialized) {
      this.showStatus('initializing', 'Initializing...', 'Setting up transcript capture');
    } else if (isCapturing) {
      this.showStatus('capturing', 'Capturing Transcripts', `${transcriptCount || 0} lines captured`);
    } else {
      this.showStatus('ready', 'Ready to Capture', 'Waiting for speech...');
    }
  }

  updateTranscriptPreview(transcripts) {
    const preview = document.getElementById('transcript-preview');
    
    if (!transcripts || transcripts.length === 0) {
      preview.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💬</div>
          <div class="empty-text">No transcripts captured yet</div>
          <div class="empty-subtext">Start speaking in the meeting to see transcripts here</div>
        </div>
      `;
      return;
    }

    // Show last 3 transcripts
    const recentTranscripts = transcripts.slice(-3);
    const html = recentTranscripts.map(transcript => {
      const time = new Date(transcript.timestamp).toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit' 
      });
      
      return `
        <div class="transcript-item">
          <div class="transcript-speaker">${this.escapeHtml(transcript.speakerName)}</div>
          <div class="transcript-text">${this.escapeHtml(transcript.text)}</div>
          <div class="transcript-time">${time}</div>
        </div>
      `;
    }).join('');

    preview.innerHTML = html;
    preview.scrollTop = preview.scrollHeight;
  }

  showStatus(type, main, sub) {
    const indicator = document.getElementById('status-indicator');
    const mainText = document.getElementById('status-main');
    const subText = document.getElementById('status-sub');
    const pulseDot = document.querySelector('.pulse-dot');

    mainText.textContent = main;
    subText.textContent = sub;

    // Remove existing status classes
    indicator.classList.remove('status-capturing', 'status-paused', 'status-error');
    pulseDot.classList.remove('pulse-success', 'pulse-warning', 'pulse-error');

    // Add appropriate class
    switch (type) {
      case 'capturing':
        indicator.classList.add('status-capturing');
        pulseDot.classList.add('pulse-success');
        break;
      case 'paused':
        indicator.classList.add('status-paused');
        pulseDot.classList.add('pulse-warning');
        break;
      case 'error':
        indicator.classList.add('status-error');
        pulseDot.classList.add('pulse-error');
        break;
    }
  }

  showError(title, message) {
    this.showStatus('error', title, message);
    this.showToast(title + ': ' + message, 'error');
  }

  async enableCaptions() {
    try {
      const result = await this.sendTabMessage({ action: 'enableCaptions' });
      if (result?.success) {
        this.hideWarning();
        this.showToast('Captions enabled successfully', 'success');
      } else {
        this.showToast('Failed to enable captions automatically', 'warning');
      }
    } catch (error) {
      console.error('[Popup] Enable captions error:', error);
      this.showToast('Error enabling captions', 'error');
    }
  }

  toggleExportOptions() {
    const exportOptions = document.getElementById('export-options');
    
    if (this.isExportOptionsVisible) {
      this.hideExportOptions();
    } else {
      exportOptions.classList.remove('hidden');
      this.isExportOptionsVisible = true;
    }
  }

  hideExportOptions() {
    const exportOptions = document.getElementById('export-options');
    exportOptions.classList.add('hidden');
    this.isExportOptionsVisible = false;
  }

  async exportTranscripts(format) {
    if (!this.currentSession?.transcripts?.length) {
      this.showToast('No transcripts to export', 'warning');
      return;
    }

    try {
      this.showLoading('Preparing export...');
      
      const result = await this.sendMessage({
        action: 'exportTranscripts',
        data: {
          transcripts: this.currentSession.transcripts,
          participants: this.currentSession.participants,
          format,
          sessionId: this.currentSession.sessionId
        }
      });

      if (result?.success) {
        this.showToast(`Transcript exported as ${result.filename}`, 'success');
        this.hideExportOptions();
      } else {
        this.showToast('Export failed: ' + (result?.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('[Popup] Export error:', error);
      this.showToast('Export failed', 'error');
    } finally {
      this.hideLoading();
    }
  }

  async clearTranscripts() {
    if (!confirm('Are you sure you want to clear all transcripts? This cannot be undone.')) {
      return;
    }

    try {
      const result = await this.sendTabMessage({ action: 'clearTranscripts' });
      if (result?.success) {
        this.currentSession = { ...this.currentSession, transcripts: [], participants: [] };
        this.updateUI();
        this.showToast('Transcripts cleared', 'success');
      } else {
        this.showToast('Failed to clear transcripts', 'error');
      }
    } catch (error) {
      console.error('[Popup] Clear error:', error);
      this.showToast('Error clearing transcripts', 'error');
    }
  }

  openSettings() {
    chrome.runtime.openOptionsPage();
  }

  openHistory() {
    chrome.tabs.create({
      url: chrome.runtime.getURL('options/options.html#history')
    });
  }

  openHelp() {
    chrome.tabs.create({
      url: 'https://github.com/your-username/google-meet-transcript#help'
    });
  }

  showLoading(text = 'Processing...') {
    const overlay = document.getElementById('loading-overlay');
    const loadingText = document.querySelector('.loading-text');
    loadingText.textContent = text;
    overlay.classList.remove('hidden');
  }

  hideLoading() {
    const overlay = document.getElementById('loading-overlay');
    overlay.classList.add('hidden');
  }

  showWarning() {
    const warning = document.getElementById('captions-warning');
    warning.classList.remove('hidden');
  }

  hideWarning() {
    const warning = document.getElementById('captions-warning');
    warning.classList.add('hidden');
  }

  showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    container.appendChild(toast);
    
    // Remove after 4 seconds
    setTimeout(() => {
      toast.remove();
    }, 4000);
  }

  formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}:${(minutes % 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`;
    }
    return `${minutes}:${(seconds % 60).toString().padStart(2, '0')}`;
  }

  escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  handleStorageChange(changes) {
    // Look for transcript updates
    for (const key in changes) {
      if (key.startsWith('transcript_') && changes[key].newValue) {
        this.currentSession = changes[key].newValue;
        this.updateUI();
        break;
      }
    }
  }

  destroy() {
    if (this.updateInterval) {
      clearInterval(this.updateInterval);
    }
  }
}

// Initialize popup when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.popupManager = new PopupManager();
});

// Cleanup on unload
window.addEventListener('beforeunload', () => {
  if (window.popupManager) {
    window.popupManager.destroy();
  }
});

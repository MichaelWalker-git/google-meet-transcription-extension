/**
 * Google Meet Transcript Extension Options JavaScript
 * Handles settings, session history, and data management
 */

class OptionsManager {
  constructor() {
    this.currentTab = 'general';
    this.settings = {};
    this.sessions = [];
    this.pendingConfirmation = null;
    
    this.init();
  }

  async init() {
    this.setupEventListeners();
    this.setupNavigation();
    await this.loadSettings();
    await this.loadSessionHistory();
    this.updateStorageInfo();
    this.setVersion();
    
    // Handle URL hash for direct navigation
    this.handleHashNavigation();
  }

  setupEventListeners() {
    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.addEventListener('click', (e) => {
        const targetTab = e.currentTarget.dataset.tab;
        this.switchTab(targetTab);
      });
    });

    // Settings controls
    this.setupSettingsEventListeners();
    
    // History controls
    this.setupHistoryEventListeners();
    
    // Privacy/Data controls
    this.setupPrivacyEventListeners();
    
    // Modal controls
    this.setupModalEventListeners();
    
    // Footer links
    this.setupFooterLinks();
  }

  setupSettingsEventListeners() {
    // Toggle switches
    document.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => {
        this.handleSettingChange(e.target.id, e.target.checked);
      });
    });

    // Select dropdowns
    document.querySelectorAll('.setting-select').forEach(select => {
      select.addEventListener('change', (e) => {
        this.handleSettingChange(e.target.id, e.target.value);
      });
    });

    // Storage management
    document.getElementById('clear-storage-btn').addEventListener('click', () => {
      this.confirmAction(
        'Clear All Storage Data',
        'This will permanently delete all transcript sessions and settings. This action cannot be undone.',
        () => this.clearAllStorage()
      );
    });
  }

  setupHistoryEventListeners() {
    document.getElementById('refresh-history-btn').addEventListener('click', () => {
      this.loadSessionHistory();
    });

    document.getElementById('export-all-btn').addEventListener('click', () => {
      this.exportAllSessions();
    });
  }

  setupPrivacyEventListeners() {
    document.getElementById('export-data-btn').addEventListener('click', () => {
      this.exportAllData();
    });

    document.getElementById('clear-all-data-btn').addEventListener('click', () => {
      this.confirmAction(
        'Delete All Extension Data',
        'This will permanently delete ALL extension data including settings, sessions, and preferences. This action cannot be undone.',
        () => this.clearAllData()
      );
    });
  }

  setupModalEventListeners() {
    document.getElementById('modal-cancel').addEventListener('click', () => {
      this.hideModal();
    });

    document.getElementById('modal-confirm').addEventListener('click', () => {
      this.executeConfirmedAction();
    });

    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target.id === 'modal-overlay') {
        this.hideModal();
      }
    });
  }

  setupFooterLinks() {
    document.getElementById('privacy-policy-link').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({
        url: chrome.runtime.getURL('privacy-policy.html')
      });
    });

    document.getElementById('support-link').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({
        url: 'https://github.com/your-username/google-meet-transcript/issues'
      });
    });

    document.getElementById('github-link').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.tabs.create({
        url: 'https://github.com/your-username/google-meet-transcript'
      });
    });
  }

  setupNavigation() {
    // Handle initial tab selection
    const urlParams = new URLSearchParams(window.location.search);
    const initialTab = urlParams.get('tab') || 'general';
    this.switchTab(initialTab);
  }

  switchTab(tabName) {
    // Update nav tabs
    document.querySelectorAll('.nav-tab').forEach(tab => {
      tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update content sections
    document.querySelectorAll('.tab-content').forEach(content => {
      content.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    this.currentTab = tabName;

    // Load tab-specific data
    if (tabName === 'history') {
      this.loadSessionHistory();
    }

    // Update URL without reloading
    const url = new URL(window.location);
    url.searchParams.set('tab', tabName);
    window.history.replaceState({}, '', url);
  }

  handleHashNavigation() {
    if (window.location.hash === '#history') {
      this.switchTab('history');
    }
  }

  async loadSettings() {
    try {
      const result = await this.sendMessage({ action: 'getSettings' });
      this.settings = result || {
        autoEnableCaptions: true,
        autoSave: true,
        notifications: true,
        updateFrequency: '500',
        exportFormat: 'txt',
        includeTimestamps: true,
        includeSpeakers: true,
        retentionDays: 30,
        analytics: false,
        encryption: false
      };

      this.updateSettingsUI();
    } catch (error) {
      console.error('[Options] Load settings error:', error);
      this.showToast('Failed to load settings', 'error');
    }
  }

  updateSettingsUI() {
    // Update checkboxes
    Object.keys(this.settings).forEach(key => {
      const element = document.getElementById(this.camelToKebab(key));
      if (element && element.type === 'checkbox') {
        element.checked = this.settings[key];
      } else if (element && element.tagName === 'SELECT') {
        element.value = this.settings[key];
      }
    });
  }

  async handleSettingChange(settingId, value) {
    try {
      const settingKey = this.kebabToCamel(settingId);
      this.settings[settingKey] = value;

      const result = await this.sendMessage({
        action: 'saveSettings',
        settings: this.settings
      });

      if (result?.success) {
        this.showToast('Settings saved', 'success');
      } else {
        this.showToast('Failed to save settings', 'error');
      }
    } catch (error) {
      console.error('[Options] Save setting error:', error);
      this.showToast('Error saving settings', 'error');
    }
  }

  async loadSessionHistory() {
    try {
      const result = await this.sendMessage({ action: 'getAllSessions' });
      this.sessions = result?.sessions || [];
      this.updateHistoryUI();
    } catch (error) {
      console.error('[Options] Load history error:', error);
      this.showToast('Failed to load session history', 'error');
    }
  }

  updateHistoryUI() {
    const sessionList = document.getElementById('session-list');
    const emptyState = document.getElementById('empty-history');

    if (this.sessions.length === 0) {
      sessionList.classList.add('hidden');
      emptyState.classList.remove('hidden');
      return;
    }

    sessionList.classList.remove('hidden');
    emptyState.classList.add('hidden');

    sessionList.innerHTML = this.sessions.map(session => this.renderSessionItem(session)).join('');

    // Add event listeners to session actions
    this.setupSessionEventListeners();
  }

  renderSessionItem(session) {
    const startDate = new Date(session.startTime);
    const duration = session.duration ? this.formatDuration(session.duration) : 'Unknown';
    const transcriptCount = session.transcripts?.length || 0;
    const participantCount = session.participants?.length || 0;

    return `
      <div class="session-item" data-session-id="${session.sessionId}">
        <div class="session-header">
          <div class="session-info">
            <h3>Meeting Session</h3>
            <div class="session-meta">
              <span>${startDate.toLocaleDateString()}</span>
              <span>${startDate.toLocaleTimeString()}</span>
              <span class="session-status ${session.isActive ? 'active' : 'completed'}">${session.isActive ? 'Active' : 'Completed'}</span>
            </div>
          </div>
        </div>
        
        <div class="session-stats">
          <div class="session-stat">
            <div class="session-stat-value">${transcriptCount}</div>
            <div class="session-stat-label">Lines</div>
          </div>
          <div class="session-stat">
            <div class="session-stat-value">${participantCount}</div>
            <div class="session-stat-label">Speakers</div>
          </div>
          <div class="session-stat">
            <div class="session-stat-value">${duration}</div>
            <div class="session-stat-label">Duration</div>
          </div>
          <div class="session-stat">
            <div class="session-stat-value">${this.formatFileSize(this.estimateSessionSize(session))}</div>
            <div class="session-stat-label">Size</div>
          </div>
        </div>
        
        <div class="session-actions">
          <button class="session-action-btn" data-action="view" data-session-id="${session.sessionId}">View</button>
          <button class="session-action-btn" data-action="export" data-session-id="${session.sessionId}">Export</button>
          <button class="session-action-btn danger" data-action="delete" data-session-id="${session.sessionId}">Delete</button>
        </div>
      </div>
    `;
  }

  setupSessionEventListeners() {
    document.querySelectorAll('.session-action-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const action = e.target.dataset.action;
        const sessionId = e.target.dataset.sessionId;
        this.handleSessionAction(action, sessionId);
      });
    });
  }

  async handleSessionAction(action, sessionId) {
    const session = this.sessions.find(s => s.sessionId === sessionId);
    if (!session) return;

    switch (action) {
      case 'view':
        this.viewSession(session);
        break;
      case 'export':
        await this.exportSession(session);
        break;
      case 'delete':
        this.confirmAction(
          'Delete Session',
          `Delete session from ${new Date(session.startTime).toLocaleDateString()}? This cannot be undone.`,
          () => this.deleteSession(sessionId)
        );
        break;
    }
  }

  viewSession(session) {
    // Open a new tab with session details
    const url = chrome.runtime.getURL('session-viewer.html') + '?sessionId=' + session.sessionId;
    chrome.tabs.create({ url });
  }

  async exportSession(session) {
    try {
      const result = await this.sendMessage({
        action: 'exportTranscripts',
        data: {
          transcripts: session.transcripts,
          participants: session.participants,
          format: this.settings.exportFormat,
          sessionId: session.sessionId
        }
      });

      if (result?.success) {
        this.showToast(`Session exported as ${result.filename}`, 'success');
      } else {
        this.showToast('Export failed: ' + (result?.error || 'Unknown error'), 'error');
      }
    } catch (error) {
      console.error('[Options] Export session error:', error);
      this.showToast('Error exporting session', 'error');
    }
  }

  async deleteSession(sessionId) {
    try {
      const result = await this.sendMessage({
        action: 'deleteSession',
        sessionId
      });

      if (result?.success) {
        this.sessions = this.sessions.filter(s => s.sessionId !== sessionId);
        this.updateHistoryUI();
        this.updateStorageInfo();
        this.showToast('Session deleted', 'success');
      } else {
        this.showToast('Failed to delete session', 'error');
      }
    } catch (error) {
      console.error('[Options] Delete session error:', error);
      this.showToast('Error deleting session', 'error');
    }
  }

  async exportAllSessions() {
    try {
      if (this.sessions.length === 0) {
        this.showToast('No sessions to export', 'warning');
        return;
      }

      // Create a combined export of all sessions
      const allData = {
        exportDate: new Date().toISOString(),
        sessions: this.sessions.map(session => ({
          sessionId: session.sessionId,
          startTime: session.startTime,
          meetingUrl: session.meetingUrl,
          transcripts: session.transcripts,
          participants: session.participants
        }))
      };

      const content = JSON.stringify(allData, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      await chrome.downloads.download({
        url: url,
        filename: `all-transcripts-${Date.now()}.json`,
        saveAs: true
      });

      this.showToast(`${this.sessions.length} sessions exported`, 'success');
    } catch (error) {
      console.error('[Options] Export all error:', error);
      this.showToast('Error exporting sessions', 'error');
    }
  }

  async exportAllData() {
    try {
      // Get all extension data
      const allData = await chrome.storage.local.get(null);
      
      const exportData = {
        exportDate: new Date().toISOString(),
        version: chrome.runtime.getManifest().version,
        settings: this.settings,
        sessions: this.sessions,
        rawData: allData
      };

      const content = JSON.stringify(exportData, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);

      await chrome.downloads.download({
        url: url,
        filename: `google-meet-transcript-backup-${Date.now()}.json`,
        saveAs: true
      });

      this.showToast('All data exported successfully', 'success');
    } catch (error) {
      console.error('[Options] Export all data error:', error);
      this.showToast('Error exporting data', 'error');
    }
  }

  async clearAllStorage() {
    try {
      await chrome.storage.local.clear();
      this.sessions = [];
      this.settings = {};
      this.updateHistoryUI();
      this.updateStorageInfo();
      this.loadSettings(); // Reload defaults
      this.showToast('All storage data cleared', 'success');
    } catch (error) {
      console.error('[Options] Clear storage error:', error);
      this.showToast('Error clearing storage', 'error');
    }
  }

  async clearAllData() {
    await this.clearAllStorage();
  }

  async updateStorageInfo() {
    try {
      const storageData = await chrome.storage.local.get(null);
      const dataSize = this.calculateDataSize(storageData);
      const maxSize = 10 * 1024 * 1024; // 10MB Chrome extension limit
      
      const usedPercentage = (dataSize / maxSize) * 100;
      
      document.getElementById('storage-used-bar').style.width = `${Math.min(usedPercentage, 100)}%`;
      document.getElementById('storage-used-text').textContent = this.formatFileSize(dataSize);
      document.getElementById('storage-total-text').textContent = this.formatFileSize(maxSize);
    } catch (error) {
      console.error('[Options] Storage info error:', error);
    }
  }

  calculateDataSize(data) {
    return new TextEncoder().encode(JSON.stringify(data)).length;
  }

  estimateSessionSize(session) {
    return new TextEncoder().encode(JSON.stringify(session)).length;
  }

  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  formatDuration(milliseconds) {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      return `${hours}h ${minutes % 60}m`;
    }
    return `${minutes}m ${seconds % 60}s`;
  }

  confirmAction(title, message, callback) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-message').textContent = message;
    this.pendingConfirmation = callback;
    this.showModal();
  }

  showModal() {
    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  hideModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    this.pendingConfirmation = null;
  }

  executeConfirmedAction() {
    if (this.pendingConfirmation) {
      this.pendingConfirmation();
      this.hideModal();
    }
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

  setVersion() {
    const manifest = chrome.runtime.getManifest();
    document.getElementById('extension-version').textContent = `v${manifest.version}`;
  }

  async sendMessage(message) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        resolve(response);
      });
    });
  }

  camelToKebab(str) {
    return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
  }

  kebabToCamel(str) {
    return str.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
  }
}

// Initialize options manager when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  window.optionsManager = new OptionsManager();
});

// Handle keyboard shortcuts
document.addEventListener('keydown', (e) => {
  // Escape key closes modal
  if (e.key === 'Escape') {
    const modal = document.getElementById('modal-overlay');
    if (!modal.classList.contains('hidden')) {
      window.optionsManager?.hideModal();
    }
  }
  
  // Ctrl+S saves current settings
  if (e.ctrlKey && e.key === 's') {
    e.preventDefault();
    window.optionsManager?.showToast('Settings auto-saved', 'info');
  }
});

/**
 * Jest Test Setup for Chrome Extension
 * Mocks Chrome APIs and provides test utilities
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    },
    getManifest: () => ({
      version: '1.0.0',
      name: 'Google Meet Transcript Capture'
    }),
    getURL: (path) => `chrome-extension://test/${path}`,
    openOptionsPage: jest.fn()
  },
  
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn(),
      remove: jest.fn(),
      clear: jest.fn()
    },
    onChanged: {
      addListener: jest.fn(),
      removeListener: jest.fn()
    }
  },
  
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn(),
    create: jest.fn(),
    onRemoved: {
      addListener: jest.fn()
    },
    onUpdated: {
      addListener: jest.fn()
    },
    onActivated: {
      addListener: jest.fn()
    }
  },
  
  action: {
    setBadgeText: jest.fn(),
    setBadgeBackgroundColor: jest.fn()
  },
  
  downloads: {
    download: jest.fn()
  }
};

// Mock DOM APIs
global.MutationObserver = jest.fn().mockImplementation((callback) => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  callback
}));

global.URL = {
  createObjectURL: jest.fn(() => 'blob:mock-url'),
  revokeObjectURL: jest.fn()
};

global.Blob = jest.fn().mockImplementation((content, options) => ({
  content,
  options,
  size: content ? content.join('').length : 0
}));

// Mock performance API
global.performance = {
  now: jest.fn(() => Date.now())
};

// Mock console methods for cleaner test output
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeEach(() => {
  // Reset all mocks before each test
  jest.clearAllMocks();
  
  // Suppress console errors/warnings in tests unless debugging
  if (!process.env.DEBUG_TESTS) {
    console.error = jest.fn();
    console.warn = jest.fn();
  }
});

afterEach(() => {
  // Restore console methods
  if (!process.env.DEBUG_TESTS) {
    console.error = originalConsoleError;
    console.warn = originalConsoleWarn;
  }
});

// Test utilities
global.testUtils = {
  // Create mock DOM element
  createElement: (tag, attributes = {}, children = []) => {
    const element = document.createElement(tag);
    Object.keys(attributes).forEach(key => {
      element.setAttribute(key, attributes[key]);
    });
    children.forEach(child => {
      if (typeof child === 'string') {
        element.textContent = child;
      } else {
        element.appendChild(child);
      }
    });
    return element;
  },

  // Mock Chrome message response
  mockChromeResponse: (response) => {
    chrome.runtime.sendMessage.mockImplementation((message, callback) => {
      if (callback) callback(response);
      return Promise.resolve(response);
    });
  },

  // Mock Chrome storage
  mockStorage: (data) => {
    chrome.storage.local.get.mockImplementation((keys, callback) => {
      const result = keys ? 
        (Array.isArray(keys) ? 
          keys.reduce((acc, key) => ({ ...acc, [key]: data[key] }), {}) :
          { [keys]: data[keys] }
        ) : data;
      if (callback) callback(result);
      return Promise.resolve(result);
    });

    chrome.storage.local.set.mockImplementation((items, callback) => {
      Object.assign(data, items);
      if (callback) callback();
      return Promise.resolve();
    });
  },

  // Create mock transcript data
  createMockTranscript: (overrides = {}) => ({
    id: 'transcript_123',
    participantId: 'participant_abc',
    speakerName: 'Test Speaker',
    text: 'This is a test transcript',
    timestamp: Date.now(),
    sequenceNumber: 1,
    ...overrides
  }),

  // Create mock session data
  createMockSession: (overrides = {}) => ({
    sessionId: 'session_123',
    startTime: Date.now() - 60000,
    meetingUrl: 'https://meet.google.com/test-meeting',
    transcripts: [],
    participants: [],
    ...overrides
  }),

  // Create mock participant data
  createMockParticipant: (overrides = {}) => ({
    id: 'participant_abc',
    name: 'Test Participant',
    imageUrl: 'https://example.com/avatar.jpg',
    firstSeen: Date.now(),
    ...overrides
  }),

  // Wait for async operations
  waitFor: (callback, timeout = 1000) => {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const check = () => {
        try {
          const result = callback();
          if (result) {
            resolve(result);
          } else if (Date.now() - startTime > timeout) {
            reject(new Error('Timeout waiting for condition'));
          } else {
            setTimeout(check, 10);
          }
        } catch (error) {
          if (Date.now() - startTime > timeout) {
            reject(error);
          } else {
            setTimeout(check, 10);
          }
        }
      };
      check();
    });
  }
};

// Global test data
global.testData = {
  mockTranscripts: [
    {
      id: 'transcript_1',
      participantId: 'participant_1',
      speakerName: 'Alice Johnson',
      text: 'Hello everyone, welcome to the meeting',
      timestamp: Date.now() - 120000,
      sequenceNumber: 1
    },
    {
      id: 'transcript_2',
      participantId: 'participant_2', 
      speakerName: 'Bob Smith',
      text: 'Thanks Alice, glad to be here',
      timestamp: Date.now() - 90000,
      sequenceNumber: 2
    }
  ],

  mockParticipants: [
    {
      id: 'participant_1',
      name: 'Alice Johnson',
      imageUrl: 'https://example.com/alice.jpg',
      firstSeen: Date.now() - 150000
    },
    {
      id: 'participant_2',
      name: 'Bob Smith', 
      imageUrl: 'https://example.com/bob.jpg',
      firstSeen: Date.now() - 120000
    }
  ],

  mockSession: {
    sessionId: 'session_test_123',
    startTime: Date.now() - 180000,
    meetingUrl: 'https://meet.google.com/abc-defg-hij',
    transcripts: [],
    participants: []
  }
};

// Add custom matchers
expect.extend({
  toBeValidSessionId(received) {
    const pass = typeof received === 'string' && received.startsWith('session_');
    return {
      message: () => pass ? 
        `expected ${received} not to be a valid session ID` :
        `expected ${received} to be a valid session ID`,
      pass
    };
  },

  toBeValidTranscriptId(received) {
    const pass = typeof received === 'string' && received.startsWith('transcript_');
    return {
      message: () => pass ?
        `expected ${received} not to be a valid transcript ID` :
        `expected ${received} to be a valid transcript ID`,
      pass
    };
  },

  toHaveBeenCalledWithMessage(received, expectedAction) {
    const calls = received.mock.calls;
    const pass = calls.some(call => call[0]?.action === expectedAction);
    return {
      message: () => pass ?
        `expected chrome.runtime.sendMessage not to be called with action ${expectedAction}` :
        `expected chrome.runtime.sendMessage to be called with action ${expectedAction}`,
      pass
    };
  }
});

console.log('[Test Setup] Chrome extension test environment initialized');

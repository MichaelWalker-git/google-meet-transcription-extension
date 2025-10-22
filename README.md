# Google Meet Transcript Capture Extension

A privacy-focused Chrome extension that captures and exports real-time transcripts from Google Meet sessions with speaker identification and multiple export formats.

## 🚀 Features

### Core Functionality
- **Real-time Transcript Capture** - Automatically captures spoken content during Google Meet sessions
- **Speaker Identification** - Identifies and tracks individual speakers with profile images
- **Multiple Export Formats** - Export transcripts as TXT, JSON, CSV, or PDF
- **Local Storage Only** - All data stored locally on your device for maximum privacy
- **Automatic Caption Management** - Can automatically enable captions when needed
- **Session History** - Browse and manage past transcript sessions

### Advanced Features
- **Duplicate Detection** - Intelligent filtering of repeated content
- **Real-time Preview** - See transcripts as they're captured in the popup
- **Storage Management** - Monitor usage and clean up old sessions
- **Performance Optimized** - Minimal impact on meeting performance
- **Responsive Design** - Works seamlessly across different screen sizes

## 📦 Installation

### From Chrome Web Store
1. Visit the [Chrome Web Store page](https://chrome.google.com/webstore/detail/google-meet-transcript)
2. Click "Add to Chrome"
3. Confirm the installation

### Manual Installation (Development)
1. Clone this repository:
   ```bash
   git clone https://github.com/your-username/google-meet-transcript-extension.git
   cd google-meet-transcript-extension
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Load the extension in Chrome:
   - Open Chrome and go to `chrome://extensions/`
   - Enable "Developer mode" in the top right
   - Click "Load unpacked" and select the project directory

## 🎯 Usage

### Quick Start
1. **Join a Google Meet** - Navigate to any Google Meet session
2. **Enable Captions** - Turn on captions in Google Meet (or let the extension do it automatically)
3. **Start Capturing** - The extension automatically begins capturing transcripts
4. **View & Export** - Click the extension icon to view captured transcripts and export them

### Detailed Workflow

#### During a Meeting
1. The extension icon will show a badge indicating capture status
2. Click the extension icon to see real-time transcript preview
3. Monitor participant count and session duration
4. Use the "Clear" button to reset the current session if needed

#### After a Meeting
1. Click "Export Transcript" to save your meeting notes
2. Choose from multiple export formats:
   - **TXT**: Simple plain text format
   - **JSON**: Structured data with timestamps and metadata  
   - **CSV**: Spreadsheet-compatible format
   - **PDF**: Formatted document (coming soon)

#### Managing Sessions
1. Right-click the extension icon and select "Options"
2. Navigate to "Session History" to see all past meetings
3. Export, view, or delete individual sessions
4. Bulk export all sessions for backup

## ⚙️ Configuration

### Settings Options

#### General Settings
- **Auto-enable Captions**: Automatically turn on captions when joining meetings
- **Auto-save Transcripts**: Continuously save transcripts during meetings  
- **Real-time Notifications**: Get notified when transcripts are captured
- **Update Frequency**: Control how often new content is processed (250ms - 2s)

#### Export & Storage
- **Default Export Format**: Choose your preferred export format
- **Include Timestamps**: Add time markers to exported transcripts
- **Include Speaker Names**: Add speaker identification to exports
- **Storage Retention**: Set how long to keep transcripts (1 week - forever)

#### Privacy Controls
- **Anonymous Analytics**: Help improve the extension (optional)
- **Data Encryption**: Encrypt stored transcript data
- **Local Storage Only**: All data stays on your device

## 🔒 Privacy & Security

### Data Protection
- **100% Local Storage**: No data sent to external servers
- **No Account Required**: Works completely offline
- **Optional Encryption**: Encrypt sensitive meeting data
- **User Control**: Export or delete your data anytime

### Permissions Used
- **Active Tab**: Access Google Meet pages to capture transcripts
- **Storage**: Save transcripts locally on your device  
- **Downloads**: Export transcripts to your chosen location

### Compliance
- GDPR compliant with full user data control
- CCPA compliant for California users
- No tracking or analytics without explicit consent

## 🛠️ Development

### Project Structure
```
transcript_chrome_extension/
├── manifest.json              # Extension manifest
├── background.js             # Service worker
├── content/
│   └── content.js           # Content script for Google Meet
├── popup/
│   ├── popup.html           # Extension popup interface
│   ├── popup.css            # Popup styles
│   └── popup.js             # Popup functionality  
├── options/
│   ├── options.html         # Settings page
│   ├── options.css          # Settings styles
│   └── options.js           # Settings functionality
├── assets/
│   └── icons/               # Extension icons
├── tests/
│   ├── setup.js             # Test configuration
│   └── unit/                # Unit tests
└── local-docs/              # Development documentation
```

### Development Setup
1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run Tests**:
   ```bash
   npm test                 # Run all tests
   npm run test:watch      # Watch mode
   npm run test:coverage   # Coverage report
   ```

3. **Linting**:
   ```bash
   npm run lint            # Check code style
   npm run lint:fix        # Auto-fix issues
   ```

4. **Build**:
   ```bash
   npm run build           # Development build
   npm run build:prod      # Production build
   ```

### Testing Strategy
- **Unit Tests**: Jest-based tests for core functionality
- **Integration Tests**: Cross-component interaction testing  
- **E2E Tests**: Puppeteer-based browser automation
- **Performance Tests**: Memory and speed benchmarking
- **Security Tests**: Permission and data safety validation

### Architecture Decisions
- **Manifest V3**: Uses modern Chrome extension APIs
- **Modular Design**: Separate concerns across multiple files
- **Event-Driven**: Efficient message passing between components
- **Privacy-First**: Local-only data storage by design
- **Performance-Optimized**: Debounced DOM observation and batch processing

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### Areas for Contribution
- **Feature Development**: New export formats, search functionality
- **Testing**: Expand test coverage, add edge case handling
- **Documentation**: User guides, API documentation
- **Accessibility**: Improve screen reader support, keyboard navigation
- **Internationalization**: Multi-language support

### Development Workflow
1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Make your changes and add tests
4. Run the full test suite: `npm test`
5. Commit your changes: `git commit -m 'Add amazing feature'`
6. Push to the branch: `git push origin feature/amazing-feature`
7. Open a Pull Request

## 📋 Roadmap

### Version 1.1 (Coming Soon)
- [ ] PDF export functionality
- [ ] Search within transcripts
- [ ] Keyboard shortcuts
- [ ] Dark mode support
- [ ] Meeting analytics dashboard

### Version 1.2 (Future)  
- [ ] AI-powered meeting summaries
- [ ] Action item extraction
- [ ] Multi-language transcript support
- [ ] Integration with note-taking apps
- [ ] Team collaboration features

### Version 2.0 (Long-term)
- [ ] Support for other video platforms
- [ ] Real-time translation
- [ ] Voice commands
- [ ] Advanced analytics
- [ ] Enterprise features

## 🐛 Troubleshooting

### Common Issues

#### Extension Not Working
- Ensure you're on a Google Meet page (`meet.google.com`)
- Check that captions are enabled in Google Meet
- Refresh the page and try again
- Check Chrome extension permissions

#### No Transcripts Captured  
- Verify captions are turned on in Google Meet
- Make sure someone is speaking in the meeting
- Check if the extension has proper permissions
- Try clicking the extension icon to see status

#### Export Not Working
- Ensure you have transcripts to export
- Check Chrome's download settings
- Verify sufficient disk space
- Try a different export format

#### Performance Issues
- Reduce update frequency in settings
- Clear old transcript sessions  
- Close other Chrome tabs
- Restart Chrome browser

### Getting Help
- Check the [FAQ](https://github.com/your-username/google-meet-transcript/wiki/FAQ)
- Search [existing issues](https://github.com/your-username/google-meet-transcript/issues)  
- Create a [new issue](https://github.com/your-username/google-meet-transcript/issues/new)
- Contact support: support@example.com

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- Google Meet for providing caption functionality
- Chrome Extensions community for development resources
- Open source contributors and testers
- Users who provide feedback and feature requests

## 📊 Stats

![Chrome Web Store Version](https://img.shields.io/chrome-web-store/v/your-extension-id)
![Chrome Web Store Users](https://img.shields.io/chrome-web-store/users/your-extension-id)
![Chrome Web Store Rating](https://img.shields.io/chrome-web-store/rating/your-extension-id)
![GitHub License](https://img.shields.io/github/license/your-username/google-meet-transcript-extension)
![GitHub Issues](https://img.shields.io/github/issues/your-username/google-meet-transcript-extension)

---

**Made with ❤️ for better meeting accessibility and productivity**

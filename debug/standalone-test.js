/**
 * Standalone Transcript Test - Copy/Paste into Google Meet Console
 * Tests transcript extraction without Chrome extension overhead
 */

console.log('🧪 STANDALONE TRANSCRIPT EXTRACTION TEST');
console.log('=======================================');

// Replicate the extension's exact logic
function testTranscriptExtraction() {
  console.log('1. 🔍 Testing selectors from extension...');
  
  const selectors = {
    transcriptContainer: '.vNKgIf.UDinHf',
    transcriptElement: '.nMcdL.bj4p3b',
    speakerName: '.KcIKyf .NWpY1d',
    speakerImage: '.Z6byG.r6DyN',
    transcriptText: '.ygicle.VbkSUe'
  };

  // Test container
  const container = document.querySelector(selectors.transcriptContainer);
  console.log('📦 Container found:', !!container, container);
  
  if (!container) {
    console.log('❌ Container not found - this is why extension fails to initialize');
    console.log('💡 Try alternative containers...');
    
    const alternatives = [
      '[role="region"][aria-label="Captions"]',
      '[aria-label*="caption" i]'
    ];
    
    alternatives.forEach(alt => {
      const altContainer = document.querySelector(alt);
      if (altContainer) {
        console.log(`✅ Alternative container found: ${alt}`, altContainer);
      }
    });
    
    return;
  }

  // Test elements
  const transcriptElements = document.querySelectorAll(selectors.transcriptElement);
  console.log(`📝 Transcript elements found: ${transcriptElements.length}`);
  
  if (transcriptElements.length === 0) {
    console.log('❌ No transcript elements found');
    return;
  }

  console.log('2. 📊 Processing each transcript element...');
  
  const extractedTranscripts = [];
  
  Array.from(transcriptElements).forEach((element, index) => {
    console.log(`\n--- Processing Element ${index + 1} ---`);
    
    const speakerNameEl = element.querySelector(selectors.speakerName);
    const speakerImageEl = element.querySelector(selectors.speakerImage);
    const transcriptTextEl = element.querySelector(selectors.transcriptText);

    console.log('Speaker element found:', !!speakerNameEl);
    console.log('Text element found:', !!transcriptTextEl);
    console.log('Image element found:', !!speakerImageEl);

    if (!speakerNameEl || !transcriptTextEl) {
      console.log('❌ Missing required elements for extraction');
      console.log('Full element HTML:', element.outerHTML.substring(0, 300));
      return;
    }

    let speakerName = speakerNameEl.textContent.trim();
    const transcriptText = transcriptTextEl.textContent.trim();
    const speakerImageUrl = speakerImageEl ? speakerImageEl.src : null;
    
    // Handle "You" speaker
    if (speakerName === 'You') {
      speakerName = 'You (Current User)';
    }
    
    if (!speakerName || !transcriptText) {
      console.log('❌ Empty speaker or text data');
      console.log('Speaker:', speakerName);
      console.log('Text preview:', transcriptText?.substring(0, 50));
      return;
    }

    const extractedData = {
      id: `transcript_${Date.now()}_${index}`,
      speakerName: speakerName,
      text: transcriptText,
      timestamp: Date.now(),
      sequenceNumber: index + 1,
      imageUrl: speakerImageUrl
    };

    console.log('✅ EXTRACTION SUCCESS:', {
      speaker: extractedData.speakerName,
      textPreview: extractedData.text.substring(0, 60) + '...',
      hasImage: !!extractedData.imageUrl
    });

    extractedTranscripts.push(extractedData);
  });

  console.log(`\n3. 📋 FINAL RESULTS:`);
  console.log(`Total transcripts extracted: ${extractedTranscripts.length}`);
  
  if (extractedTranscripts.length > 0) {
    console.log('✅ SUCCESS! Extension should capture these transcripts:');
    extractedTranscripts.forEach((transcript, i) => {
      console.log(`${i + 1}. [${transcript.speakerName}]: "${transcript.text.substring(0, 80)}..."`);
    });
    
    // Store for testing
    window.extractedTranscripts = extractedTranscripts;
    console.log('\n💾 Stored results in window.extractedTranscripts');
    
    console.log('\n🔧 If extension still not working:');
    console.log('- Container selector works, elements found');
    console.log('- Problem likely in extension message passing or storage');
    console.log('- Extension should show these transcripts in popup');
    
  } else {
    console.log('❌ FAILED - No transcripts extracted');
    console.log('🔍 Check if elements have the expected structure');
  }

  return extractedTranscripts;
}

// Simulate extension's processTranscripts method
function simulateExtensionProcessing() {
  console.log('\n4. 🤖 Simulating Extension Processing...');
  
  const mockExtension = {
    transcripts: [],
    participants: new Map(),
    
    addTranscript: function(transcriptData) {
      // Check duplicates (simplified)
      const isDuplicate = this.transcripts.some(existing => 
        existing.text === transcriptData.text &&
        existing.speakerName === transcriptData.speakerName
      );

      if (!isDuplicate) {
        this.transcripts.push(transcriptData);
        console.log(`Added transcript #${this.transcripts.length}: ${transcriptData.speakerName}`);
        
        // Add participant
        const participantId = `participant_${btoa(transcriptData.speakerName).substring(0, 8)}`;
        if (!this.participants.has(participantId)) {
          this.participants.set(participantId, {
            name: transcriptData.speakerName,
            firstSeen: Date.now()
          });
        }
      }
    }
  };

  if (window.extractedTranscripts) {
    window.extractedTranscripts.forEach(transcript => {
      mockExtension.addTranscript(transcript);
    });
    
    console.log('\n📊 Extension would show:');
    console.log(`Lines: ${mockExtension.transcripts.length}`);
    console.log(`Participants: ${mockExtension.participants.size}`);
    console.log('Participants:', Array.from(mockExtension.participants.values()).map(p => p.name));
  }
}

// Run the test
console.log('🚀 Starting standalone test...');
console.log('This replicates your extension logic exactly.');

setTimeout(() => {
  const results = testTranscriptExtraction();
  if (results && results.length > 0) {
    simulateExtensionProcessing();
  }
  
  console.log('\n✅ Test complete!');
  console.log('If this shows successful extraction but extension still fails,');
  console.log('the issue is in Chrome extension messaging, not transcript detection.');
  
}, 1000);

console.log('⏱️ Running test in 1 second...');

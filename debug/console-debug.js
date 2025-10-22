/**
 * Console Debug Script
 * Run this directly in browser console to identify current Google Meet caption selectors
 * Copy and paste this entire script into the browser console while on Google Meet
 */

console.log('🔍 Google Meet Caption Selector Detective');
console.log('==========================================');

function findCaptionElements() {
  console.log('\n1. 🎯 Looking for caption containers...');
  
  // Check for various possible caption containers
  const containerSelectors = [
    '[role="region"][aria-label*="caption" i]',
    '[role="region"][aria-label*="transcript" i]',
    '[aria-label*="caption" i]',
    '[aria-label*="subtitle" i]',
    '.captions',
    '.transcript',
    '.live-caption',
    '[data-caption]'
  ];
  
  let foundContainers = [];
  
  containerSelectors.forEach(selector => {
    const elements = document.querySelectorAll(selector);
    if (elements.length > 0) {
      console.log(`✅ Found ${elements.length} containers with: ${selector}`);
      foundContainers.push(...elements);
      
      // Show details of each container
      elements.forEach((el, i) => {
        console.log(`   Container ${i + 1}:`, {
          tagName: el.tagName,
          ariaLabel: el.getAttribute('aria-label'),
          className: el.className,
          id: el.id,
          textLength: el.textContent?.length || 0,
          hasChildren: el.children.length
        });
      });
    }
  });

  if (foundContainers.length === 0) {
    console.log('❌ No caption containers found with standard selectors');
    
    // Fallback: look for any element with "caption" in aria-label
    const anyCaption = document.querySelector('[aria-label*="caption" i], [aria-label*="subtitle" i]');
    if (anyCaption) {
      console.log('🔍 Found potential caption element:', anyCaption);
    } else {
      console.log('💡 Try enabling captions first, then run this script again');
    }
    return;
  }

  console.log('\n2. 📝 Looking for transcript text elements...');
  
  foundContainers.forEach((container, containerIndex) => {
    console.log(`\n--- Checking Container ${containerIndex + 1} ---`);
    
    // Look for transcript-like elements within this container
    const textElements = container.querySelectorAll('div');
    console.log(`Found ${textElements.length} divs in container`);
    
    // Filter for elements that look like transcripts
    const transcriptCandidates = [];
    textElements.forEach((div, i) => {
      const text = div.textContent?.trim();
      const hasImage = div.querySelector('img');
      const hasSubstantialText = text && text.length > 15;
      const hasMultipleChildren = div.children.length > 1;
      
      if (hasSubstantialText && (hasImage || hasMultipleChildren)) {
        transcriptCandidates.push({
          element: div,
          text: text.substring(0, 100) + (text.length > 100 ? '...' : ''),
          hasImage,
          childrenCount: div.children.length,
          index: i
        });
      }
    });
    
    if (transcriptCandidates.length > 0) {
      console.log(`🎯 Found ${transcriptCandidates.length} transcript candidates:`);
      transcriptCandidates.slice(0, 5).forEach((candidate, i) => {
        console.log(`   ${i + 1}. "${candidate.text}"`);
        console.log(`      - Has image: ${candidate.hasImage}`);
        console.log(`      - Children: ${candidate.childrenCount}`);
        
        // Try to extract speaker name
        const possibleSpeaker = extractSpeakerName(candidate.element);
        if (possibleSpeaker) {
          console.log(`      - Possible speaker: "${possibleSpeaker}"`);
        }
      });
      
      // Store the best candidates globally for testing
      window.transcriptCandidates = transcriptCandidates.map(c => c.element);
      console.log('\n💾 Stored transcript candidates in window.transcriptCandidates for testing');
      
    } else {
      console.log('❌ No transcript-like elements found in this container');
    }
  });

  return foundContainers;
}

function extractSpeakerName(element) {
  // Try multiple strategies to find speaker name
  const strategies = [
    // Look for text near images
    () => {
      const img = element.querySelector('img');
      if (img) {
        const parent = img.closest('div');
        const spans = parent?.querySelectorAll('span');
        for (const span of spans || []) {
          const text = span.textContent?.trim();
          if (text && text.length < 50 && text.length > 2) {
            return text;
          }
        }
      }
      return null;
    },
    
    // Look for the shortest text (speaker names are usually short)
    () => {
      const allText = element.querySelectorAll('*');
      let shortest = null;
      let shortestLength = 999;
      
      for (const el of allText) {
        const text = el.textContent?.trim();
        if (text && text.length < shortestLength && text.length > 2 && text.length < 50) {
          shortest = text;
          shortestLength = text.length;
        }
      }
      return shortest;
    },
    
    // Look for bold/emphasized text
    () => {
      const emphasized = element.querySelectorAll('b, strong, [style*="font-weight"], span');
      for (const el of emphasized) {
        const text = el.textContent?.trim();
        if (text && text.length < 50 && text.length > 2) {
          return text;
        }
      }
      return null;
    }
  ];

  for (const strategy of strategies) {
    const result = strategy();
    if (result) return result;
  }
  
  return null;
}

function testCurrentSelectors() {
  console.log('\n3. 🧪 Testing our current selectors...');
  
  const currentSelectors = {
    container: '.vNKgIf.UDinHf',
    elements: '.nMcdL.bj4p3b',
    speaker: '.KcIKyf .NWpY1d',
    text: '.ygicle.VbkSUe'
  };
  
  Object.entries(currentSelectors).forEach(([name, selector]) => {
    const found = document.querySelectorAll(selector);
    console.log(`${name} (${selector}): ${found.length} found`);
    if (found.length > 0) {
      console.log(`   Sample:`, found[0]);
    }
  });
}

function generateNewSelectors() {
  console.log('\n4. 🔧 Generating new selector strategy...');
  
  if (window.transcriptCandidates && window.transcriptCandidates.length > 0) {
    const firstCandidate = window.transcriptCandidates[0];
    const container = firstCandidate.closest('[role="region"], div[aria-label]') || 
                     firstCandidate.parentElement;
    
    console.log('🎯 Recommended selectors for your extension:');
    console.log('Container selector:', getUniqueSelector(container));
    console.log('Element selector:', getUniqueSelector(firstCandidate));
    
    // Test extraction on first candidate
    console.log('\n🧪 Testing extraction on first candidate:');
    const speaker = extractSpeakerName(firstCandidate);
    const text = firstCandidate.textContent?.trim();
    console.log('Extracted speaker:', speaker);
    console.log('Extracted text (first 100 chars):', text?.substring(0, 100));
    
  } else {
    console.log('❌ No transcript candidates found. Make sure captions are enabled and people are speaking.');
  }
}

function getUniqueSelector(element) {
  // Generate a reasonable selector for the element
  if (element.id) return `#${element.id}`;
  if (element.getAttribute('aria-label')) return `[aria-label="${element.getAttribute('aria-label')}"]`;
  if (element.getAttribute('role')) return `[role="${element.getAttribute('role')}"]`;
  
  // Fallback to class names (though these are fragile)
  if (element.className) {
    const classes = element.className.split(' ').slice(0, 2); // First 2 classes
    return '.' + classes.join('.');
  }
  
  return element.tagName.toLowerCase();
}

// Main execution
console.log('🚀 Starting Google Meet caption detection...');
console.log('Make sure captions are enabled and someone is speaking!');

setTimeout(() => {
  findCaptionElements();
  testCurrentSelectors();
  generateNewSelectors();
  
  console.log('\n✅ Analysis complete!');
  console.log('📋 Summary:');
  console.log('- Check if any containers were found above');  
  console.log('- Look for transcript candidates');
  console.log('- Copy the recommended selectors if any were generated');
  console.log('\nIf no elements found, try:');
  console.log('1. Enable captions in Google Meet');
  console.log('2. Wait for someone to speak');
  console.log('3. Run this script again');
  
}, 3000);

console.log('⏱️  Analysis will complete in 3 seconds...');

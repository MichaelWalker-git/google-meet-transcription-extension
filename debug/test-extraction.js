/**
 * Quick Test Script - Run in Google Meet Console
 * Tests if our selectors are actually capturing transcript data
 */

console.log('🧪 Testing Google Meet Transcript Extraction');
console.log('=============================================');

// Test our current selectors
const selectors = {
  transcriptContainer: '.vNKgIf.UDinHf',
  transcriptElement: '.nMcdL.bj4p3b',
  speakerName: '.KcIKyf .NWpY1d',
  speakerImage: '.Z6byG.r6DyN',
  transcriptText: '.ygicle.VbkSUe'
};

console.log('1. 🔍 Checking selectors...');

const container = document.querySelector(selectors.transcriptContainer);
const elements = document.querySelectorAll(selectors.transcriptElement);

console.log('Container found:', !!container);
console.log('Transcript elements found:', elements.length);

if (elements.length > 0) {
  console.log('\n2. 📝 Testing data extraction...');
  
  Array.from(elements).forEach((element, index) => {
    console.log(`\n--- Transcript Element ${index + 1} ---`);
    
    const speakerEl = element.querySelector(selectors.speakerName);
    const textEl = element.querySelector(selectors.transcriptText);
    const imageEl = element.querySelector(selectors.speakerImage);
    
    const speaker = speakerEl?.textContent?.trim();
    const text = textEl?.textContent?.trim();
    const image = imageEl?.src;
    
    console.log('Speaker:', speaker || 'NOT FOUND');
    console.log('Text (first 100 chars):', text?.substring(0, 100) || 'NOT FOUND');
    console.log('Image:', image ? 'Found' : 'Not found');
    
    if (speaker && text) {
      console.log('✅ EXTRACTION SUCCESSFUL');
      
      // Simulate what the extension would do
      const transcriptData = {
        speakerName: speaker === 'You' ? 'You (Current User)' : speaker,
        text: text,
        timestamp: Date.now()
      };
      
      console.log('Would capture:', transcriptData);
    } else {
      console.log('❌ EXTRACTION FAILED - Missing speaker or text');
    }
    
    console.log('Raw element HTML (first 200 chars):', element.outerHTML.substring(0, 200));
  });
} else {
  console.log('\n❌ No transcript elements found');
  console.log('💡 Make sure:');
  console.log('   1. Captions are enabled (you should see caption text in the Meet UI)');
  console.log('   2. Someone is speaking');
  console.log('   3. You can visually see the captions in Google Meet');
}

console.log('\n3. 🎤 Testing manual extraction...');
// Try to manually find transcript content
const allDivs = document.querySelectorAll('div');
const divsWithText = Array.from(allDivs).filter(div => {
  const text = div.textContent?.trim();
  return text && text.length > 10 && text.length < 500;
});

console.log(`Found ${divsWithText.length} divs with substantial text`);

// Look for ones that might be captions
const captionLikeDivs = divsWithText.filter(div => {
  const text = div.textContent?.trim();
  const hasImage = div.querySelector('img[src*="googleusercontent.com"]');
  const hasShortText = text.length < 200; // Captions are usually shorter
  
  return hasImage || hasShortText;
});

if (captionLikeDivs.length > 0) {
  console.log(`\n🎯 Found ${captionLikeDivs.length} potential caption elements:`);
  captionLikeDivs.slice(0, 3).forEach((div, i) => {
    console.log(`${i + 1}. "${div.textContent?.substring(0, 80)}..."`);
    console.log(`   Classes: ${div.className}`);
  });
}

console.log('\n✅ Test complete! Check the results above.');

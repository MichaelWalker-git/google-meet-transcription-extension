#!/usr/bin/env node

/**
 * Build script for Google Meet Transcript Extension
 * Creates a clean distribution package for Chrome Web Store
 */

const fs = require('fs');
const path = require('path');

console.log('🚀 Building Google Meet Transcript Extension...');

// Create dist directory
const distDir = path.join(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  fs.rmSync(distDir, { recursive: true });
}
fs.mkdirSync(distDir, { recursive: true });

// Files to include in distribution
const filesToInclude = [
  'manifest.json',
  'background.js',
  'privacy-policy.html'
];

// Directories to copy
const dirsToCopy = [
  { src: 'content', dest: 'content' },
  { src: 'popup', dest: 'popup' },
  { src: 'options', dest: 'options' },
  { src: 'assets', dest: 'assets' }
];

// Copy individual files
console.log('📄 Copying core files...');
filesToInclude.forEach(file => {
  const srcPath = path.join(__dirname, '../', file);
  const destPath = path.join(distDir, file);
  
  if (fs.existsSync(srcPath)) {
    fs.copyFileSync(srcPath, destPath);
    console.log(`  ✓ ${file}`);
  } else {
    console.log(`  ⚠️  ${file} (not found)`);
  }
});

// Copy directories
console.log('📁 Copying directories...');
dirsToCopy.forEach(({ src, dest }) => {
  const srcPath = path.join(__dirname, '../', src);
  const destPath = path.join(distDir, dest);
  
  if (fs.existsSync(srcPath)) {
    fs.mkdirSync(destPath, { recursive: true });
    copyDir(srcPath, destPath);
    console.log(`  ✓ ${src}/`);
  } else {
    console.log(`  ⚠️  ${src}/ (not found)`);
  }
});

// Create placeholder icons if assets directory doesn't exist
const assetsDir = path.join(distDir, 'assets/icons');
if (!fs.existsSync(assetsDir)) {
  console.log('🎨 Creating placeholder icons...');
  fs.mkdirSync(assetsDir, { recursive: true });
  
  // Create simple placeholder icon files (you should replace these with actual icons)
  const iconSizes = [16, 32, 48, 128];
  iconSizes.forEach(size => {
    const iconPath = path.join(assetsDir, `icon${size}.png`);
    // Create a simple text file as placeholder - replace with actual PNG files
    fs.writeFileSync(iconPath, `Placeholder icon ${size}x${size} - Replace with actual PNG`);
    console.log(`  ✓ icon${size}.png (placeholder)`);
  });
}

// Create package info
const packageInfo = {
  name: "Google Meet Transcript Capture",
  version: "1.0.0",
  description: "Privacy-focused transcript capture for Google Meet sessions",
  build_date: new Date().toISOString(),
  files_included: getFileList(distDir)
};

fs.writeFileSync(
  path.join(distDir, 'package-info.json'), 
  JSON.stringify(packageInfo, null, 2)
);

console.log('✅ Build complete!');
console.log(`📦 Distribution package created in: ${distDir}`);
console.log('');
console.log('📋 Next Steps for Chrome Web Store:');
console.log('1. Replace placeholder icons in assets/icons/ with actual PNG files');
console.log('2. Update privacy-policy.html with your contact details');
console.log('3. Zip the dist/ folder contents (not the folder itself)');
console.log('4. Upload to Chrome Developer Dashboard');
console.log('5. Fill out store listing with description, screenshots, etc.');

// Helper functions
function copyDir(src, dest) {
  const entries = fs.readdirSync(src, { withFileTypes: true });
  
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    
    if (entry.isDirectory()) {
      fs.mkdirSync(destPath, { recursive: true });
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function getFileList(dir, relativePath = '') {
  const files = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.join(relativePath, entry.name);
    
    if (entry.isDirectory()) {
      files.push(...getFileList(fullPath, relPath));
    } else {
      files.push(relPath);
    }
  }
  
  return files;
}

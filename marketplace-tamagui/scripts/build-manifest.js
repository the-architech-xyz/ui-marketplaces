#!/usr/bin/env node

/**
 * Build Manifest Script for Tamagui UI Marketplace
 * 
 * Scans the ui/ directory and generates a manifest.json file
 * that maps component names to their template paths.
 */

const fs = require('fs');
const path = require('path');

const MARKETPLACE_ROOT = path.resolve(__dirname, '..');
const UI_DIR = path.join(MARKETPLACE_ROOT, 'ui');
const OUTPUT_FILE = path.join(MARKETPLACE_ROOT, 'manifest.json');

/**
 * Recursively scan directory for .tpl files
 */
function scanDirectory(dir, baseDir = dir) {
  const files = [];
  
  if (!fs.existsSync(dir)) {
    console.warn(`Directory not found: ${dir}`);
    return files;
  }
  
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    
    if (entry.isDirectory()) {
      files.push(...scanDirectory(fullPath, baseDir));
    } else if (entry.isFile() && entry.name.endsWith('.tpl')) {
      const relativePath = path.relative(baseDir, fullPath);
      files.push({
        name: entry.name,
        path: relativePath,
        fullPath
      });
    }
  }
  
  return files;
}

/**
 * Extract component name from file path
 * ui/i18n/locale-switcher.tsx.tpl -> locale-switcher
 */
function extractComponentName(filePath) {
  const basename = path.basename(filePath);
  // Remove .tsx.tpl or .ts.tpl extension
  return basename.replace(/\.(tsx?\.tpl)$/, '');
}

/**
 * Extract feature name from file path
 * ui/i18n/locale-switcher.tsx.tpl -> i18n
 */
function extractFeatureName(filePath) {
  const parts = filePath.split(path.sep);
  // ui/feature-name/component.tsx.tpl
  if (parts.length >= 2 && parts[0] === 'ui') {
    return parts[1];
  }
  return 'unknown';
}

/**
 * Build the manifest
 */
function buildManifest() {
  console.log('Building manifest for Tamagui UI Marketplace...');
  console.log(`Scanning directory: ${UI_DIR}`);
  
  const files = scanDirectory(UI_DIR, MARKETPLACE_ROOT);
  console.log(`Found ${files.length} template files`);
  
  const components = {};
  const features = {};
  
  for (const file of files) {
    const componentName = extractComponentName(file.name);
    const featureName = extractFeatureName(file.path);
    
    // Add to components map
    components[componentName] = {
      path: `./${file.path}`,
      feature: featureName
    };
    
    // Add to features map
    if (!features[featureName]) {
      features[featureName] = [];
    }
    features[featureName].push(componentName);
    
    console.log(`  - ${componentName} (${featureName})`);
  }
  
  const manifest = {
    name: 'tamagui',
    version: '1.0.0',
    description: 'Tamagui UI components for Architech',
    components,
    features
  };
  
  // Write manifest file
  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(manifest, null, 2));
  console.log(`\nManifest written to: ${OUTPUT_FILE}`);
  console.log(`Total components: ${Object.keys(components).length}`);
  console.log(`Total features: ${Object.keys(features).length}`);
  
  return manifest;
}

// Run if executed directly
if (require.main === module) {
  try {
    buildManifest();
    process.exit(0);
  } catch (error) {
    console.error('Error building manifest:', error);
    process.exit(1);
  }
}

module.exports = { buildManifest };


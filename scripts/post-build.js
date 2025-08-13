const fs = require('fs');
const path = require('path');

console.log('Running post-build script...');

try {
  // Move files from dist-main/src/main to dist-main root
  const srcMainDir = path.join('dist-main', 'src', 'main');
  if (fs.existsSync(srcMainDir)) {
    const files = fs.readdirSync(srcMainDir);
    files.forEach(file => {
      const source = path.join(srcMainDir, file);
      const target = path.join('dist-main', file);
      
      if (fs.statSync(source).isDirectory()) {
        // Copy directory recursively
        copyDirRecursive(source, target);
      } else {
        // Copy file
        fs.copyFileSync(source, target);
      }
      console.log(`✓ Moved ${file}`);
    });
  }

  // Move shared files from dist-main/src/shared to dist-main/shared
  const srcSharedDir = path.join('dist-main', 'src', 'shared');
  const targetSharedDir = path.join('dist-main', 'shared');
  if (fs.existsSync(srcSharedDir)) {
    if (!fs.existsSync(targetSharedDir)) {
      fs.mkdirSync(targetSharedDir, { recursive: true });
    }
    
    const files = fs.readdirSync(srcSharedDir);
    files.forEach(file => {
      const source = path.join(srcSharedDir, file);
      const target = path.join(targetSharedDir, file);
      fs.copyFileSync(source, target);
      console.log(`✓ Moved shared/${file}`);
    });
  }

  // Remove src directory
  if (fs.existsSync(path.join('dist-main', 'src'))) {
    fs.rmSync(path.join('dist-main', 'src'), { recursive: true, force: true });
    console.log('✓ Cleaned up src directory');
  }

  // Create database directory if it doesn't exist
  const dbDir = path.join('dist-main', 'database');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }

  // Copy schema.sql
  const schemaSource = path.join('src', 'main', 'database', 'schema.sql');
  const schemaTarget = path.join('dist-main', 'database', 'schema.sql');
  
  if (fs.existsSync(schemaSource)) {
    fs.copyFileSync(schemaSource, schemaTarget);
    console.log('✓ Copied schema.sql');
  } else {
    console.warn('⚠ schema.sql not found at', schemaSource);
  }

  // Check if main.js was created
  const mainJs = path.join('dist-main', 'main.js');
  if (fs.existsSync(mainJs)) {
    console.log('✓ main.js created successfully');
  } else {
    console.error('✗ main.js not found');
  }

  // Fix relative imports in compiled files
  const filesToFix = [
    path.join('dist-main', 'main.js'),
    path.join('dist-main', 'database', 'database.js'),
    path.join('dist-main', 'services', 'timeService.js'),
    path.join('dist-main', 'services', 'loggingService.js'),
    path.join('dist-main', 'services', 'audioService.js'),
    path.join('dist-main', 'services', 'schedulerService.js')
  ];

  filesToFix.forEach(filePath => {
    if (fs.existsSync(filePath)) {
      let content = fs.readFileSync(filePath, 'utf-8');
      
      // For main.js, replace ../shared with ./shared (since it runs from project root)  
      if (path.basename(filePath) === 'main.js') {
        content = content.replace(/require\("\.\.\/shared\//g, 'require("./shared/');
      } else {
        // For other files, replace ../../shared with ../shared  
        content = content.replace(/require\("\.\.\/\.\.\/shared\//g, 'require("../shared/');
      }
      
      fs.writeFileSync(filePath, content);
      console.log(`✓ Fixed imports in ${path.basename(filePath)}`);
    }
  });

  console.log('Post-build script completed');
} catch (error) {
  console.error('Error in post-build script:', error);
  process.exit(1);
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true });
  }
  
  const files = fs.readdirSync(src);
  files.forEach(file => {
    const srcPath = path.join(src, file);
    const destPath = path.join(dest, file);
    
    if (fs.statSync(srcPath).isDirectory()) {
      copyDirRecursive(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  });
}
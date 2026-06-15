const fs = require('fs');
const path = require('path');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(function(file) {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) { 
      results = results.concat(walk(file));
    } else { 
      if (file.endsWith('.jsx')) results.push(file);
    }
  });
  return results;
}

const files = walk('src/app');
let total = 0;

for (const file of files) {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  
  // Find className strings that contain BOTH bg-surface-base and min-h-screen
  // We use a regex that matches className="...", className={'...'} or className={`...`}
  content = content.replace(/className=(["'{`])([\s\S]*?min-h-screen[\s\S]*?)\1/g, (match, quote, classes) => {
    if (classes.includes('bg-surface-base')) {
      const newClasses = classes.replace(/\bbg-surface-base\b/g, '').replace(/  +/g, ' ').trim();
      return `className=${quote}${newClasses}${quote}`;
    }
    return match;
  });

  if (content !== original) {
    fs.writeFileSync(file, content);
    console.log('Updated', file);
    total++;
  }
}
console.log('Total files updated:', total);

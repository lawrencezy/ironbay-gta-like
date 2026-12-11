// Inline the JS parts into the HTML shell -> dist/index.html
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, 'src');
const parts = ['a_core.js', 'b_world.js', 'c_ents.js', 'd_game.js'].map(f => fs.readFileSync(path.join(src, f), 'utf8'));
const js = "(()=>{'use strict';\n" + parts.join('\n') + "\n})();";
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'game.js'), js);
const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
const out = shell.replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), out);
console.log('built', (out.length / 1024).toFixed(1) + ' KB');

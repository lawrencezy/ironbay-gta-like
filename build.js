// Inline the JS parts into the HTML shell -> dist/index.html
const fs = require('fs');
const path = require('path');
const src = path.join(__dirname, 'src');
// every src/NN_name.js, in the order of its number
const files = fs.readdirSync(src).filter(f => /^\d\d_.*\.js$/.test(f)).sort();
const parts = files.map(f => '// ---- ' + f + ' ----\n' + fs.readFileSync(path.join(src, f), 'utf8'));
const js = "(()=>{'use strict';\n" + parts.join('\n') + "\n})();";
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'game.js'), js);
const shell = fs.readFileSync(path.join(src, 'shell.html'), 'utf8');
const out = shell.replace('/*JS*/', () => js);
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), out);
// link preview picture for chat apps (og:image in shell.html points at it)
fs.copyFileSync(path.join(__dirname, 'docs', 'og.jpg'), path.join(__dirname, 'dist', 'og.jpg'));
console.log('built', files.length, 'files,', (out.length / 1024).toFixed(1) + ' KB');

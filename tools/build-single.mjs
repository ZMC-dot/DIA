import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const htmlPath = path.join(root, 'index.html');
let html = fs.readFileSync(htmlPath, 'utf8');

const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="styles.css">', `<style>\n${css}\n</style>`);
const themeCss = fs.readFileSync(path.join(root, 'theme-paper.css'), 'utf8');
html = html.replace('<link rel="stylesheet" href="theme-paper.css">', `<style>\n${themeCss}\n</style>`);

let count = 0;
html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (_, relative) => {
  const content = fs.readFileSync(path.join(root, relative), 'utf8');
  count += 1;
  return `<script>\n${content}\n</script>`;
});

const outDir = path.join(root, 'dist');
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'CMIES-Diagnosis-demo.html'), html, 'utf8');
console.log(`Built dist/CMIES-Diagnosis-demo.html (${count} scripts, ${(html.length / 1024).toFixed(1)} KB)`);

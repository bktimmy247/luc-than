import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const target = join(process.cwd(), 'dist/index.html');
const runtime = readFileSync(join(process.cwd(), 'src/ui/lore-an-ba-dao-runtime.js'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/ui/lore-an-ba-dao.css'), 'utf8');
new Function(runtime);

let html = readFileSync(target, 'utf8');
html = html.replace(/<style id="hv-lore-css">[\s\S]*?<\/style>\n?/, '');
html = html.replace(/<script id="hv-lore-js">[\s\S]*?<\/script>\n?/, '');
html = html.replace('</head>', `<style id="hv-lore-css">${css}</style>\n</head>`);
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('Lore body end missing');
html = html.slice(0, end) + `<script id="hv-lore-js">${runtime}</script>\n` + html.slice(end);
writeFileSync(target, html);
console.log('An Bá Đạo lore overlay installed');

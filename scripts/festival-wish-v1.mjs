import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const target = join(process.cwd(), 'dist/index.html');
const runtime = readFileSync(join(process.cwd(), 'src/ui/festival-wish.js'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/ui/festival-wish.css'), 'utf8');
new Function(runtime);

let html = readFileSync(target, 'utf8');
html = html.replace(/<style id="hv-wish-css">[\s\S]*?<\/style>\n?/, '');
html = html.replace(/<script id="hv-wish-js">[\s\S]*?<\/script>\n?/, '');
html = html.replace('</head>', `<style id="hv-wish-css">${css}</style>\n</head>`);
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('wish body end missing');
html = html.slice(0, end) + `<script id="hv-wish-js">${runtime}</script>\n` + html.slice(end);
writeFileSync(target, html);
console.log('Festival wish scroll installed');

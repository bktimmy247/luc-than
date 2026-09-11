import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const target = join(process.cwd(), 'dist/index.html');
const domain = readFileSync(join(process.cwd(), 'src/domain/hunt/hunt-run.mjs'), 'utf8')
  .replace(/^export /gm, '');
const runtime = readFileSync(join(process.cwd(), 'src/ui/hunt-runtime.js'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/ui/hunt-screen.css'), 'utf8');
new Function(domain);
new Function(runtime);

let html = readFileSync(target, 'utf8');
html = html.replace(/<style id="hv-hunt-css">[\s\S]*?<\/style>\n?/, '');
html = html.replace(/<script id="hv-hunt-js">[\s\S]*?<\/script>\n?/, '');
html = html.replace('</head>', `<style id="hv-hunt-css">${css}</style>\n</head>`);
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('Hunt shell body end missing');
html = html.slice(0, end)
  + `<script id="hv-hunt-js">(()=>{\n${domain}\n${runtime}\n})();</script>\n`
  + html.slice(end);
writeFileSync(target, html);
console.log('Hunt lacquer screen installed');

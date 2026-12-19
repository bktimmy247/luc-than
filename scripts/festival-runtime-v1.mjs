import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// Keep the classic inline script and its execution order for offline builds.
// The domain and UI files are the only sources; do not check in their generated copy.
export function installFestivalRuntime(root) {
  const target = join(root, 'dist/index.html');
  const domain = readFileSync(join(root, 'src/domain/festival/festival-run.mjs'), 'utf8')
    .replace(/^export /gm, '');
  const runtime = readFileSync(join(root, 'src/ui/festival-runtime.js'), 'utf8');
  const css = readFileSync(join(root, 'src/ui/festival-screen.css'), 'utf8');
  new Function(domain);
  new Function(runtime);

  let html = readFileSync(target, 'utf8');
  if (html.includes('id="hv-festival-css"') || html.includes('id="hv-festival-js"')) {
    throw new Error('Festival runtime already present');
  }
  const head = html.indexOf('</head>');
  if (head < 0) throw new Error('Festival shell head end missing');
  html = html.slice(0, head) + `<style id="hv-festival-css">${css}</style>\n` + html.slice(head);
  const body = html.lastIndexOf('</body>');
  if (body < 0) throw new Error('Festival shell body end missing');
  const script = `<script id="hv-festival-js">(()=>{\n${domain}\n${runtime}\n})();</script>\n`;
  writeFileSync(target, html.slice(0, body) + script + html.slice(body));
}

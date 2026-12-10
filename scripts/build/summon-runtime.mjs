import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// S6-DC-P1 marker contract (audit strategy B): this module only fills explicit
// `<!--HV_BUILD:*-->` slots placed at its chain position by build-static.mjs
// (placeBuildMarker). The old self-removal regexes are gone: a consumed slot
// cannot be re-injected, so idempotency is an assert on the installed ids.
const HEAD_SLOT = '<!--HV_BUILD:summon-head-->';
const BODY_SLOT = '<!--HV_BUILD:summon-body-->';

const target = join(process.cwd(), 'dist/index.html');
const domain = readFileSync(join(process.cwd(), 'src/domain/summon/summon-pull.mjs'), 'utf8')
  .replace(/^export /gm, '');
const showcase = readFileSync(join(process.cwd(), 'src/domain/summon/showcase.mjs'), 'utf8').replace(/^export /gm, '');
const runtime = readFileSync(join(process.cwd(), 'src/ui/summon-runtime.js'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/ui/summon-screen.css'), 'utf8');
new Function(domain);
new Function(runtime);

function fillSlot(html, slot, payload) {
  const parts = html.split(`${slot}\n`);
  if (parts.length !== 2) throw new Error(`Build slot ${slot} must appear exactly once, found ${parts.length - 1}`);
  if (payload.includes(slot)) throw new Error(`Payload must not contain its own slot ${slot}`);
  return parts[0] + payload + parts[1];
}

let html = readFileSync(target, 'utf8');
if (html.includes('id="hv-summon-css"') || html.includes('id="hv-summon-js"')) {
  throw new Error('Summon runtime already installed');
}
html = fillSlot(html, HEAD_SLOT, `<style id="hv-summon-css">${css}</style>\n`);
html = fillSlot(html, BODY_SLOT, `<script id="hv-summon-js">(()=>{\n${domain}\n${showcase}\n${runtime}\n})();</script>\n`);
writeFileSync(target, html);
console.log('Summon lacquer screen installed');

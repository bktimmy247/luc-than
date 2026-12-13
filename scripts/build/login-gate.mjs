import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// S6-DC-P1 marker contract (audit strategy B): this module only fills explicit
// `<!--HV_BUILD:*-->` slots placed at its chain position by build-static.mjs
// (placeBuildMarker). The old self-removal regexes are gone: a consumed slot
// cannot be re-injected, so idempotency is an assert on the installed ids.
const HEAD_SLOT = '<!--HV_BUILD:login-noise-head-->';
const BODY_SLOT = '<!--HV_BUILD:login-body-->';

const target = join(process.cwd(), 'dist/index.html');
const runtime = readFileSync(join(process.cwd(), 'src/ui/login-gate-runtime.js'), 'utf8');
const css = readFileSync(join(process.cwd(), 'src/ui/login-gate.css'), 'utf8');
const noise = readFileSync(join(process.cwd(), 'src/ui/abort-noise-runtime.js'), 'utf8');
new Function(runtime);
new Function(noise);

function fillSlot(html, slot, payload) {
  const parts = html.split(`${slot}\n`);
  if (parts.length !== 2) throw new Error(`Build slot ${slot} must appear exactly once, found ${parts.length - 1}`);
  if (payload.includes(slot)) throw new Error(`Payload must not contain its own slot ${slot}`);
  return parts[0] + payload + parts[1];
}

let html = readFileSync(target, 'utf8');
if (html.includes('id="hv-login-gate-css"') || html.includes('id="hv-login-gate-js"') || html.includes('id="hv-abort-noise-js"')) {
  throw new Error('Login gate already installed');
}
html = fillSlot(html, HEAD_SLOT, `<script id="hv-abort-noise-js">${noise}</script>\n<style id="hv-login-gate-css">${css}</style>\n`);
html = fillSlot(html, BODY_SLOT, `<script id="hv-login-gate-js">${runtime}</script>\n`);
writeFileSync(target, html);
console.log('Login gate (video + register/login) installed');

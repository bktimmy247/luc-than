import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const target = join(process.cwd(), 'dist/index.html');
let runtime = readFileSync(join(process.cwd(), 'src/ui/hunt-3d-runtime.js'), 'utf8');
// TKT-0158 (S6-fold battle-enter-audio-v1): the integrated host keeps the unlocked shared
// music bus, so neutralize THIS injected copy only. src/ui/hunt-3d-runtime.js keeps its
// standalone hush (tests/battle-enter-audio L158-T5 + wave-l-ux read the source file).
const hushFrom = `  function hushParentBgm() {
    try {
      if (typeof bgmPlayer !== 'undefined' && bgmPlayer) bgmPlayer.pause(); window.HonVietAudio?.stopMusic?.();
    } catch {}
    try { window.HonVietAudio?.stopCombat?.(); } catch {}
  }`;
if (!runtime.includes(hushFrom)) throw new Error('hunt-3d hush owner anchor missing');
runtime = runtime.replace(hushFrom, `  function hushParentBgm() {
    // TKT-0158: shared audio bus owns music during overlay battle.
  }`);
const css = readFileSync(join(process.cwd(), 'src/ui/hunt-3d.css'), 'utf8');
new Function(runtime);

let html = readFileSync(target, 'utf8');
html = html.replace(/<style id="hv-hunt-3d-css">[\s\S]*?<\/style>\n?/, '');
html = html.replace(/<script id="hv-hunt-3d-js">[\s\S]*?<\/script>\n?/, '');
html = html.replace('</head>', `<style id="hv-hunt-3d-css">${css}</style>\n</head>`);
const end = html.lastIndexOf('</body>');
if (end < 0) throw new Error('Săn Boss 3d body end missing');
html = html.slice(0, end)
  + `<script id="hv-hunt-3d-js">${runtime}</script>\n`
  + html.slice(end);
writeFileSync(target, html);
console.log('Săn Boss 3D overlay installed');

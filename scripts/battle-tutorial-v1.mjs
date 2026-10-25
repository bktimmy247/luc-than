/* Hồn Việt — build step: chèn Battle Tutorial v1 vào dist/battle.html.
 *
 * Vì sao là build step: battle.html là monolith ~670KB và đang có nhiều owner
 * patch khác cùng ghi vào nó. Sửa tay vào file sẽ xung đột với Tôm và với các
 * patch phía trên. Ở đây chỉ làm đúng 3 việc, idempotent:
 *   1) bọc điểm gọi beginBattle() lúc autoStart bằng cổng hướng dẫn;
 *   2) bọc nút "Vào trận" (chế độ mở trực tiếp battle.html) bằng cùng cổng;
 *   3) chèn module src/runtime/battle-tutorial-v1.js trước </body>.
 *
 * Không đổi luật trận, không đổi timing khi hướng dẫn không bật.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MODULE_PATH = 'src/runtime/battle-tutorial-v1.js';
const SCRIPT_ID = 'hv-battle-tutorial';
const INSTALLED_MARKER = `id="${SCRIPT_ID}"`;

const AUTO_MARKER = '        try { beginBattle(); if(state.mode==="battle")__hvNotifyBattleReady(); }';
const START_MARKER = '  dom.startButton.addEventListener("click", beginBattle);';

/* AutoStart: giữ beginBattle lại, nhưng BÁO battle-ready trước để index.html bỏ tấm
   phủ "Đang vào trận…" — nếu không tấm phủ che mất hướng dẫn. Vòng retry
   [50,400,1200,2500] sẽ tự thoát khi hướng dẫn đang mở (isActive) để không
   đánh cược mở trận sớm. */
const AUTO_PATCHED = `        try {
          const __hvTut = window.__hvBattleTutorial;
          if (__hvTut && __hvTut.isActive && __hvTut.isActive()) return;
          if (__hvTut && __hvTut.wanted && __hvTut.wanted()) { __hvNotifyBattleReady(); __hvTut.show(beginBattle); return; }
          beginBattle(); if(state.mode==="battle")__hvNotifyBattleReady();
        }`;

const START_PATCHED = `  dom.startButton.addEventListener("click", function () {
    const __hvTut = window.__hvBattleTutorial;
    if (__hvTut && __hvTut.wanted && __hvTut.wanted()) { __hvTut.show(beginBattle); return; }
    beginBattle();
  });`;

export function patchBattleTutorial(html, root = process.cwd()) {
  if (html.includes(INSTALLED_MARKER)) return html;

  const source = readFileSync(join(root, MODULE_PATH), 'utf8');
  if (/^\s*(?:import|export)\s/m.test(source)) {
    throw new Error('battle-tutorial: module phải là IIFE thuần, không import/export');
  }
  if (source.includes('</script')) {
    throw new Error('battle-tutorial: module không được chứa chuỗi đóng thẻ script');
  }

  if (!html.includes(AUTO_MARKER)) {
    throw new Error('battle-tutorial: không tìm thấy điểm autoStart beginBattle trong battle.html');
  }
  if (!html.includes(START_MARKER)) {
    throw new Error('battle-tutorial: không tìm thấy listener nút Vào trận trong battle.html');
  }

  let out = html
    .replace(AUTO_MARKER, AUTO_PATCHED)
    .replace(START_MARKER, START_PATCHED);

  const closeIndex = out.lastIndexOf('</body>');
  if (closeIndex < 0) throw new Error('battle-tutorial: battle.html thiếu </body>');

  const block = `<script id="${SCRIPT_ID}">\n${source}\n</script>\n`;
  out = out.slice(0, closeIndex) + block + out.slice(closeIndex);
  return out;
}

/* Nối hậu tố ?tutorial=1 vào URL mở battle trong index.html.
 *
 * Vì sao không sửa thẳng index.html: combat-domain-3q-adapter-v1.mjs (và 2 script QA
 * khác) neo nguyên văn dòng `const url = \`battle.html?embedded=1...\`` để chèn
 * hậu tố của chúng. Sửa source sẽ làm gãy các anchor đó. Vì vậy patch này chạy
 * CUỐI CÙNG trên dist/index.html và chỉ thêm một biến + một hậu tố. */
const INDEX_MARKER = '/* hv-battle-tutorial: first battle */';
const URL_PATTERN = /( *)const url = (`battle\.html\?embedded=1&session=\$\{encodeURIComponent\(sessionId\)\}&autostart=1&v=[^`]*`);/;

export function patchBattleShellUrl(html) {
  if (html.includes(INDEX_MARKER)) return html;

  const match = html.match(URL_PATTERN);
  if (!match) {
    throw new Error('battle-tutorial: không tìm thấy dòng URL battle.html trong dist/index.html');
  }

  const indent = match[1];
  const template = match[2];
  const open = template.slice(0, -1); // bỏ backtick đóng

  const replacement = [
    `${indent}${INDEX_MARKER}`,
    `${indent}const tutorialSuffix = (typeof P !== "undefined" && P && P.battleTutorial && P.battleTutorial.seen === false) ? "&tutorial=1" : "";`,
    `${indent}const url = ${open}\${tutorialSuffix}\`;`
  ].join('\n');

  return html.replace(match[0], replacement);
}

export default patchBattleTutorial;

// Owner 2026-10-25: 'khi Đình Lôi team địch atk thì nhân vật slot 2,3,4,5 quân ta bị chớp nháy'.
//
// Đình Lôi ships 14 atlases of 3840x2160 - 31.6 MiB each once decoded, 443 MiB in total. One of his actions pulls in
// idle + cast + projectile + impact + shield (~158 MiB), more than the whole iPhone atlas budget, so the shared cache
// evicts the idle pages of every hero on our side and they blink until re-decoded. The battle already had a phone path
// for him (__HV_DINH_LOI_MOBILE_ATLASES) but the table was empty and the draw call hard-coded the 480x270 cell, so it
// could never have worked.
//
// Deep-clean P2 m4/4: the cell-from-natural-size draw rewrite (cw/ch) is pre-applied in source
// battle.html. This step only computes the hashed glow-sheet table and fills the explicit
// /*HV_BUILD:dinh-loi-mobile*/ slot — no ad-hoc code anchors remain.
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {join} from 'node:path';

export function installDinhLoiMobileAtlases(root) {
  const tablePath = join(root, 'assets', 'characters', 'dinh-loi', 'mobile', 'mobile-atlases.json');
  if (!existsSync(tablePath)) throw new Error('DINH_LOI_MOBILE: ' + tablePath + ' missing');
  const table = JSON.parse(readFileSync(tablePath, 'utf8'));
  const file = join(root, 'dist', 'battle.html');
  let html = readFileSync(file, 'utf8');
  // The asset step renames files with a content hash (basic-impact-atlas.0090860713c81885.png) and the battle looks
  // the phone copy up by that exact source, so key the table by the names the build actually wrote.
  const names = /DINH_LOI_ASSET_NAMES=Object\.freeze\((\{[^}]*\})\)/.exec(html);
  if (!names) throw new Error('DINH_LOI_MOBILE: DINH_LOI_ASSET_NAMES not found');
  const hashed = Object.values(JSON.parse(names[1].replace(/(\w+):/g, '"$1":')));
  const byHash = {};
  for (const [plain, entry] of Object.entries(table)) {
    const base = plain.split('/').pop().replace(/\.png$/, '');
    const f = hashed.find(h => h === base + '.png' || h.startsWith(base + '.'));
    if (!f) throw new Error('DINH_LOI_MOBILE: no built name for ' + base);
    byHash['assets/characters/dinh-loi/' + f] = entry;
  }
  const slot = '/*HV_BUILD:dinh-loi-mobile*/{}';
  const n = html.split(slot).length - 1;
  if (n !== 1) throw new Error(`DINH_LOI_MOBILE: slot found ${n}x (expected exactly once)`);
  html = html.replace(slot, '/* dinh-loi-mobile-v1 */' + JSON.stringify(byHash));
  writeFileSync(file, html);
  console.log(`Dinh Loi phone atlases: ${Object.keys(table).length} glow sheets at half size, body sheets untouched`);
}

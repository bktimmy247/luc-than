import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Owner 2026-11-03: skin son mai cho Tuong / Ren / Kho / San Boss.
 * Tach rieng mot the <style> de khong lam lech snapshot cua core-screen-polish.
 */
export function installLacquerHalls(root) {
  const path = join(root, 'dist/index.html');
  const html = readFileSync(path, 'utf8');
  if (!html.includes('</head>')) throw new Error('Lacquer halls: head missing');
  if (html.includes('id="hv-lacquer-halls"')) throw new Error('Lacquer halls installed twice');
  const files = ['hero-roster-lacquer.css', 'forge-hall-lacquer.css', 'vault-hunt-lacquer.css'];
  const css = files.map(f => readFileSync(join(root, 'src/ui', f), 'utf8')).join('\n');
  writeFileSync(path, html.replace('</head>', `<style id="hv-lacquer-halls">\n${css}\n</style>\n</head>`));
}

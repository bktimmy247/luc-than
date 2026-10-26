import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Installs the shared UI system into dist/index.html:
 *   1. design-tokens.css  — the one type/spacing/colour scale
 *   2. screen-shell.css   — the six patterns every screen is assembled from
 *   3. hub-backdrop.css   — which painted layers the hub shows
 *
 * Runs after the per-screen styles and before the legibility floor, so screens
 * can override a shell default but the 11px/44px floor still wins.
 *
 * Idempotent: replaces its own <style> blocks instead of throwing, so a rebuild
 * over an existing dist cannot fail.
 */
export function installUiSystem(root) {
  const path = join(root, 'dist/index.html');
  let html = readFileSync(path, 'utf8');

  const blocks = [
    ['ui-tokens', readFileSync(join(root, 'src/ui/design-tokens.css'), 'utf8')],
    ['ui-shell', readFileSync(join(root, 'src/ui/screen-shell.css'), 'utf8')],
    ['ui-hub', readFileSync(join(root, 'src/ui/hub-backdrop.css'), 'utf8')],
  ];

  for (const [id] of blocks) {
    html = html.replace(new RegExp(`<style id="lt-${id}">[\\s\\S]*?</style>\\n?`), '');
  }

  const injected = blocks
    .map(([id, css]) => `<style id="lt-${id}">\n${css}\n</style>`)
    .join('\n');

  html = html.replace('</head>', `${injected}\n</head>`);

  writeFileSync(path, html);

  const installed = readFileSync(path, 'utf8');
  for (const [id] of blocks) {
    if (!installed.includes(`id="lt-${id}"`)) throw new Error(`UI system: ${id} block missing after write`);
  }
}

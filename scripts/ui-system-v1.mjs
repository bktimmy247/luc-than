import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Installs the shared UI system into dist/index.html:
 *   1. design-tokens.css  — the one type/spacing/colour scale
 *   2. screen-shell.css   — the six patterns every screen is assembled from
 *
 * Runs after the per-screen styles and before the legibility floor, so screens
 * can override a shell default but the 11px/44px floor still wins.
 *
 * Idempotent: replaces its own two <style> blocks instead of throwing, so a
 * rebuild over an existing dist cannot fail.
 */
export function installUiSystem(root) {
  const path = join(root, 'dist/index.html');
  let html = readFileSync(path, 'utf8');

  const tokens = readFileSync(join(root, 'src/ui/design-tokens.css'), 'utf8');
  const shell = readFileSync(join(root, 'src/ui/screen-shell.css'), 'utf8');

  for (const id of ['ui-tokens', 'ui-shell']) {
    html = html.replace(new RegExp(`<style id="lt-${id}">[\\s\\S]*?</style>\\n?`), '');
  }

  html = html.replace(
    '</head>',
    `<style id="lt-ui-tokens">\n${tokens}\n</style>\n<style id="lt-ui-shell">\n${shell}\n</style>\n</head>`
  );

  writeFileSync(path, html);

  const installed = readFileSync(path, 'utf8');
  for (const id of ['lt-ui-tokens', 'lt-ui-shell']) {
    if (!installed.includes(`id="${id}"`)) throw new Error(`UI system: ${id} block missing after write`);
  }
}

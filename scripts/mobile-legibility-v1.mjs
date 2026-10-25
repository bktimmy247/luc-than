import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

/**
 * Installs the hub navigation legibility floor into dist/index.html.
 *
 * Must run AFTER installCoreScreenPolish: every earlier theme pass reduces the
 * hub label sizes on phones (down to 7.5px), so this block has to be the last
 * <style> in the document to win the cascade.
 *
 * Idempotent on purpose - unlike the core polish installer it replaces its own
 * block instead of throwing, so a rebuild on an existing dist cannot fail.
 */
export function installMobileLegibility(root){
  const path = join(root, 'dist/index.html');
  let html = readFileSync(path, 'utf8');
  if (!html.includes('</head>')) throw new Error('Mobile legibility: head missing');

  const css = readFileSync(join(root, 'src/ui/mobile-legibility.css'), 'utf8');
  const block = `<style id="lt-mobile-legibility">\n${css}\n</style>\n</head>`;

  const marker = html.indexOf('<style id="lt-mobile-legibility">');
  if (marker !== -1) {
    const end = html.indexOf('</style>', marker);
    if (end === -1) throw new Error('Mobile legibility: existing block is not closed');
    html = html.slice(0, marker) + block + html.slice(end + '</style>'.length);
  } else {
    html = html.replace('</head>', block);
  }

  writeFileSync(path, html);

  // The floor is only useful if it really is the last stylesheet in the head.
  // (The document keeps further <style> blocks inside <body>; those are out of
  // scope - only the head order decides which hub rules win the cascade.)
  const installed = readFileSync(path, 'utf8');
  const headEnd = installed.indexOf('</head>');
  const lastHeadStyle = installed.lastIndexOf('<style', headEnd);
  if (lastHeadStyle === -1 || !installed.startsWith('<style id="lt-mobile-legibility">', lastHeadStyle)) {
    throw new Error('Mobile legibility: block is not the last <style> inside <head>');
  }
}

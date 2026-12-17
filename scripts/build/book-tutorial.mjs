// Thien Thu (owner 2026-12-17, "Lam ban thu"): sach mo dau game huong dan nguoi choi moi.
// Doc nguon trong src/ui/book-tutorial/ va gan vao dist/index.html: CSS truoc </head>,
// JS (noi dung trang + renderer canvas 2D + runtime) truoc </body>. Chay cuoi chuoi build.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const BOOK_TUTORIAL_JS = ['steps.js', 'renderer.js', 'runtime.js'];

export function bookTutorialBlocks(root) {
  const dir = join(root, 'src/ui/book-tutorial');
  const css = readFileSync(join(dir, 'book-tutorial.css'), 'utf8');
  const js = BOOK_TUTORIAL_JS.map(f => readFileSync(join(dir, f), 'utf8')).join('\n');
  if (/<\/script/i.test(js) || /<\/style/i.test(css)) throw new Error('book tutorial: source must not close its own tag');
  return {
    head: `<style id="hv-booktut-css">\n${css}</style>\n`,
    body: `<script id="hv-booktut-js">\n${js}</script>\n`
  };
}

export function installBookTutorial(root, file = 'index.html') {
  const path = join(root, 'dist', file);
  let html = readFileSync(path, 'utf8');
  if (html.includes('id="hv-booktut-css"') || html.includes('id="hv-booktut-js"')) throw new Error('book tutorial already installed');
  const { head, body } = bookTutorialBlocks(root);
  const h = html.indexOf('</head>');
  if (h < 0) throw new Error('book tutorial: </head> missing');
  html = html.slice(0, h) + head + html.slice(h);
  const b = html.lastIndexOf('</body>');
  if (b < 0) throw new Error('book tutorial: </body> missing');
  html = html.slice(0, b) + body + html.slice(b);
  writeFileSync(path, html);
}

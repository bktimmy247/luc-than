import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

// S6a: the tower / arena / expedition concept skins are plain static fragments
// now (src/ui/folded/index-concepts-{head,body}.html). They used to be the last
// three writers before </head> and </body>; this call keeps that exact chain
// position so dist stays byte-identical. No anchors inside the fragment, no
// per-skin logic, no src/ui/*-concept.js reads at build time.
export function installFoldedIndexBlocks(root) {
  const dist = join(root, 'dist', 'index.html');
  let html = readFileSync(dist, 'utf8');
  const head = readFileSync(join(root, 'src/ui/folded/index-concepts-head.html'), 'utf8');
  const body = readFileSync(join(root, 'src/ui/folded/index-concepts-body.html'), 'utf8');
  if (html.includes('id="hv-tower-concept-css"')) throw new Error('folded concept blocks already present');
  const h = html.indexOf('</head>');
  if (h < 0) throw new Error('folded index blocks: head anchor missing');
  html = html.slice(0, h) + head + html.slice(h);
  const b = html.lastIndexOf('</body>');
  if (b < 0) throw new Error('folded index blocks: body anchor missing');
  html = html.slice(0, b) + body + html.slice(b);
  writeFileSync(dist, html);
}

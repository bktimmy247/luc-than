import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

export async function installBootShellPreview(root) {
  const index = join(root, 'dist/index.html');
  const html = await readFile(index, 'utf8');
  if (html.includes('id="hv-boot-shell-preview"')) return;
  if (!html.includes('<head>')) throw new Error('Boot shell preview: missing HTML head');
  const art = await sharp(join(root, 'assets/ui/loading/boot-bg.webp'))
    .resize({ width: 144, withoutEnlargement: true })
    .webp({ quality: 38 })
    .toBuffer();
  if (art.length > 6 * 1024) throw new Error('Boot shell preview exceeds 6 KiB');
  const inline = '<style id="hv-boot-shell-preview">#hvBoot{--hvb-preview:url("data:image/webp;base64,' +
    art.toString('base64') + '")}</style>';
  await writeFile(index, html.replace('<head>', '<head>' + inline));
}

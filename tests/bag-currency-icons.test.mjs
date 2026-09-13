import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(root, rel), 'utf8');

function pngCenter(rel) {
  const script = [
    'from PIL import Image',
    'import json',
    `im=Image.open(${JSON.stringify(join(root, rel))}).convert("RGBA")`,
    'c=im.getpixel((im.size[0]//2, im.size[1]//2))',
    'k=im.getpixel((0,0))',
    'print(json.dumps({"w":im.size[0],"h":im.size[1],"r":c[0],"g":c[1],"b":c[2],"a":c[3],"cornerA":k[3]}))'
  ].join('\n');
  return JSON.parse(execFileSync('python3', ['-c', script], { encoding: 'utf8' }));
}

test('L121-T1: túi Đạo cụ dùng PNG chung, không lửa Hoạt lực', () => {
  const ui = read('src/ui/bag-hall-runtime.js');
  assert.match(ui, /hv-bag-ico/);
  assert.match(ui, /assets\/items\/materials\/gold\.png/);
  assert.match(ui, /assets\/ui\/festival\/bbr\/gems\.png/);
  assert.match(ui, /assets\/items\/materials\/tinh-luc\.png/);
  assert.match(ui, /assets\/items\/materials\/hoat-luc\.png/);
  assert.match(ui, /assets\/ui\/festival\/bbr\/so\.png/);
  assert.doesNotMatch(ui, /cell\('t-mat',\s*'🔥'/);
  assert.doesNotMatch(ui, /ic:\s*'🔥'/);
  assert.doesNotMatch(ui, /document\.addEventListener\(['"](?:click|pointerdown)/);
});

test('L121-T2: Hoạt lực là bình đỏ cùng dáng Tinh, không đống lửa', () => {
  const hoatPath = 'assets/items/materials/hoat-luc.png';
  const bbrPath = 'assets/ui/festival/bbr/hoat.png';
  const tinhPath = 'assets/items/materials/tinh-luc.png';
  assert.equal(existsSync(join(root, hoatPath)), true);
  assert.equal(existsSync(join(root, bbrPath)), true);
  const hoat = pngCenter(hoatPath);
  const bbr = pngCenter(bbrPath);
  const tinh = pngCenter(tinhPath);
  assert.equal(hoat.w, 256);
  assert.equal(hoat.h, 256);
  assert.equal(tinh.w, 256);
  assert.equal(hoat.cornerA, 0);
  assert.ok(hoat.r > 180, 'tâm Hoạt phải đỏ');
  assert.ok(hoat.r > hoat.g + 40, 'đỏ hơn lục — không cam lửa');
  assert.ok(hoat.g < 140, 'không vàng lửa');
  assert.ok(bbr.r > 180 && bbr.r > bbr.g + 40 && bbr.g < 140);
  const bbrUi = read('src/ui/bach-bao-ruong-runtime.js');
  assert.match(bbrUi, /hoat:\s*'assets\/(?:items\/materials\/hoat-luc|ui\/festival\/bbr\/hoat)\.png'/);
});

test('L121-T3: ô túi icon to; Chợ Tinh/Hoạt local path', () => {
  const css = read('src/ui/bag-hall.css');
  assert.match(css, /\.hv-bag-ico\{[^}]*width:\s*(7[8-9]|8[0-9]|9[0-6])%/);
  assert.match(css, /\.hv-bag-ico\{[^}]*object-fit:\s*contain/);
  const shop = read('src/ui/shop-runtime.js');
  assert.match(shop, /assets\/items\/materials\/tinh-luc\.png/);
  assert.match(shop, /assets\/items\/materials\/hoat-luc\.png/);
  assert.doesNotMatch(shop, /luc-than\.vercel\.app\/assets\/items\/materials/);
});

test('L121-T4: không document click; giá shop điểm đóng băng', () => {
  const bag = read('src/ui/bag-hall-runtime.js');
  const bbr = read('src/ui/bach-bao-ruong-runtime.js');
  assert.doesNotMatch(bag, /document\.addEventListener\(['"](?:click|pointerdown)/);
  assert.match(bbr, /pts:\s*100/);
  assert.match(bbr, /pts:\s*250/);
  assert.match(bbr, /pts:\s*400/);
  assert.match(bbr, /pts:\s*800/);
  assert.match(bbr, /pts:\s*1500/);
  assert.match(bbr, /pts:\s*3000/);
});

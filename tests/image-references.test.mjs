import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

// Owner 01/01/2027: "Sửa ảnh thiếu". Hồng Tuyến, Tàn Nguyệt, Thanh Ngưu và Thủy Luân được đóng gói lại ảnh (đổi mã
// băm trong tên) nhưng index.html, rương treo máy và màn kết quả vẫn giữ tên cũ, nên người chơi thấy khung trống.
// Bài này đọc đúng bản dist mà người chơi tải về: ảnh nào được gọi tên mà không có file thì báo lỗi, và số đo khung
// hình của từng tướng phải khớp runtime-meta.json. Sửa: trỏ lại tên file hiện có, không xoá dòng trong danh sách.
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const IMAGE = /(?<![\w$}])((?:\.{1,2}\/)*)(assets\/[^\s"'`()<>\\?#,|;$]+?\.(?:webp|png|jpe?g|gif|svg|avif))/g;

// Không phải ảnh người chơi tải: build-static.mjs cố ý không đưa ba atlas chiêu cũ của Đình Lôi vào dist,
// chỉ còn mô tả atlasPath trong hv-skill-atlas-registry-v1 và không nơi nào nạp nó.
const NOT_LOADED = new Set(['cast', 'wave', 'impact'].map(k => `assets/characters/dinh-loi/skill1-${k}-atlas.png`));

const pages = () => {
  assert.ok(existsSync(join(dist, 'index.html')), 'run npm run build first');
  const top = readdirSync(dist).filter(f => /\.(html|js|css)$/.test(f));
  const styles = readdirSync(join(dist, 'styles')).filter(f => f.endsWith('.css')).map(f => 'styles/' + f);
  return [...top, ...styles];
};
const files = new Map();
const listing = dir => {
  if (!files.has(dir)) files.set(dir, existsSync(join(dist, dir)) ? readdirSync(join(dist, dir)) : []);
  return files.get(dir);
};
const shipped = path => {
  const dir = posix.dirname(path), name = posix.basename(path);
  if (!name.includes('*')) return listing(dir).includes(name);
  const [head, tail] = name.split('*'); // landmark keys such as portrait-*.webp
  return listing(dir).some(f => f.startsWith(head) && f.endsWith(tail));
};

test('every image named by the shipped pages and stylesheets exists', () => {
  const missing = new Set();
  let seen = 0;
  for (const page of pages()) {
    let text = readFileSync(join(dist, page), 'utf8');
    if (page.endsWith('.css')) text = text.replace(/\/\*[\s\S]*?\*\//g, ''); // comments may mention retired art
    for (const [, up, path] of text.matchAll(IMAGE)) {
      seen++;
      // url() in styles/*.css resolves from styles/, so it needs ../assets; HTML and inline scripts resolve from the root.
      const target = page.endsWith('.css') ? posix.join(posix.dirname(page), up + path) : path;
      if (!shipped(target) && !NOT_LOADED.has(target)) missing.add(`${page}: ${target}`);
    }
  }
  assert.ok(seen > 2000, `scanner found only ${seen} references`);
  assert.deepEqual([...missing].sort(), []);
});

// Tên ảnh ghép lúc chạy ('assets/ui/account-pets/' + id + '.png'): lấy đúng danh sách id trong trang rồi kiểm từng file.
test('every image name built at runtime from a fixed list exists', () => {
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  const block = (start, end) => {
    const a = html.indexOf(start), b = html.indexOf(end, a);
    assert.ok(a >= 0 && b > a, `list not found: ${start}`);
    return html.slice(a, b);
  };
  const ids = (start, end, re) => {
    const found = [...block(start, end).matchAll(re)].map(m => m[1]);
    assert.ok(found.length, `no ids in ${start}`);
    return found;
  };
  const id = /\bid: ?'([\w-]+)'/g, value = /: ?'([\w-]+)'/g, quoted = /'(\w+)'/g;
  const wanted = [];
  for (const [list, dir] of Object.entries({ RELICS: 'relics', PETS: 'pets', SPIRITS: 'spirits', DIVINES: 'divines',
    ANTIQUES: 'antiques', LUCKS: 'luck', ILLUSIONS: 'illusions', FISHES: 'fish' }))
    wanted.push(...ids(`const ACCOUNT_${list} = Object.freeze([`, ']);', id).map(x => `assets/ui/account-${dir}/${x}.png`));
  wanted.push(...ids('const CABINET_ART = {', '}', value).map(x => `assets/ui/shop/tubao-${x}.webp`));
  wanted.push(...ids('const NIGHT_ART = Object.freeze({', '}', /: ?'([\w-]+)'/g).map(x => `assets/ui/shop/hac-thi-${x}.webp`));
  wanted.push(...ids('const LICH_LUYEN_SPOKES = Object.freeze([', ']);', /key: ?'(\w+)'/g).map(x => `assets/daily/spokes/${x}.jpg`));
  wanted.push(...ids('const TOWER_TRIALS = Object.freeze({', '\n});', id).map(x => `assets/ui/tower/seal-${x}.png`));
  wanted.push(...ids('const STORY_BOSS_IDLE = Object.freeze([', ']);', /\/, '([\w-]+)'/g).map(x => `assets/hunt/${x}/idle.webp`));
  for (const hero of ids('VC_SKILL_SEAL_HEROES = Object.freeze([', '])', quoted))
    for (const slot of ['basic', 'ultimate', 'passive']) wanted.push(`assets/ui/skill-seals/${hero}/${slot}.jpg`);
  for (const slot of ids('const SLOT_ART = {', '}', value))
    for (const rar of ['b', 'a', 's', 'ss', 'ssr']) wanted.push(`assets/items/equipment/slots/${slot}-${rar}.webp`);
  assert.deepEqual(wanted.filter(path => !shipped(path)), []);
});

// Tên file đúng mà số ô, kích thước ô cũ thì tướng bị cắt hoặc lệch: so với runtime-meta.json của chính tướng đó.
test('hero sheets on the detail, idle chest and result screens use the packed frame grid', () => {
  const stale = [], metas = new Map();
  const sheets = slug => {
    if (!metas.has(slug)) {
      const file = join(root, 'assets/characters', slug, 'runtime-meta.json'), map = new Map();
      if (existsSync(file)) {
        const meta = JSON.parse(readFileSync(file, 'utf8'));
        for (const clip of Object.values(meta.clips || {})) for (const page of clip.pages || []) map.set(page.file, { ...clip, frames: [page.frames, clip.frames] });
        if (meta.detail) map.set(meta.detail.file, { ...meta.detail, frames: [meta.detail.frames] });
      }
      metas.set(slug, map);
    }
    return metas.get(slug);
  };
  let checked = 0;
  for (const file of ['index.html', 'src/ui/folded/afk-chest-runtime-v1-body.html', 'src/ui/folded/p3-result-motion-body.html']) {
    for (const [text, slug, name] of readFileSync(join(root, file), 'utf8').matchAll(/\{"src":"assets\/characters\/([^"/]+)\/([^"/]+)"[^{}]*\}/g)) {
      const row = JSON.parse(text), sheet = sheets(slug).get(name);
      if (!sheet) continue; // legacy heroes have no runtime-meta.json; the first test still checks the file
      checked++;
      // A multi-page clip (Bé An) lists either the frames on the page or the frames of the whole clip.
      if ('frames' in row && !sheet.frames.includes(row.frames)) stale.push(`${file}: ${slug}/${name} frames ${row.frames} != ${sheet.frames}`);
      for (const key of ['cols', 'cellW', 'cellH'])
        if (key in row && row[key] !== sheet[key]) stale.push(`${file}: ${slug}/${name} ${key} ${row[key]} != ${sheet[key]}`);
    }
  }
  assert.ok(checked > 300, `checked only ${checked} sheets`);
  assert.deepEqual(stale, []);
});

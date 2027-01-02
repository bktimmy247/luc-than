// Gói tài nguyên tải sẵn (owner 01/01/2027: "lần đầu tiên vào game thì tải tài nguyên luôn").
// Chạy CUỐI build, sau mọi owner đã viết lại HTML, để đường dẫn trong gói đúng là thứ game sẽ gọi:
//   1. cắt khung đầu của idle chi tiết từng tướng thành ảnh chờ nhỏ (cùng khung, cùng vị trí);
//   2. ghi dist/asset-pack.json: mỗi tệp có dung lượng và mã băm nội dung, chia nhóm theo tướng;
//   3. gắn src/ui/asset-pack.js vào index.html và chép src/sw.js ra gốc trang.
// Không nén lại hình nào: tệp trong gói là tệp đang chạy trong game.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export const POSTER_DIR = 'assets/characters/detail-poster-v1';
const PATH_RE = /assets\/[A-Za-z0-9_\-.\/@]+?\.(?:webp|png|jpe?g|wav|mp3|m4a|svg|woff2)(?![A-Za-z0-9])/g;
const sha8 = data => createHash('sha256').update(data).digest('hex').slice(0, 8);
const unique = list => [...new Set(list)];

export function readInlineJson(html, name) {
  const match = html.match(new RegExp('(?:var|const|let)\\s+' + name + '\\s*=\\s*(?=[{\\[])'));
  if (!match) throw new Error('Asset pack: missing ' + name);
  const open = match.index + match[0].length;
  let depth = 0, quoted = false;
  for (let i = open; i < html.length; i++) {
    const ch = html[i];
    if (quoted) { if (ch === '\\') i++; else if (ch === '"') quoted = false; continue; }
    if (ch === '"') quoted = true;
    else if (ch === '{' || ch === '[') depth++;
    else if ((ch === '}' || ch === ']') && --depth === 0) return JSON.parse(html.slice(open, i + 1));
  }
  throw new Error('Asset pack: unterminated ' + name);
}

export async function buildDetailPosters(root, detail) {
  const posters = {};
  mkdirSync(join(root, 'dist', POSTER_DIR), { recursive: true });
  const jobs = Object.entries(detail), worker = async () => {
    for (let job; (job = jobs.shift());) {
      const [id, clip] = job;
      // Bản rõ của chính khung 0, cùng ô cellW x cellH, nên khi idle tải xong không bị nhảy hình.
      const data = await sharp(join(root, 'dist', clip.src))
        .extract({ left: 0, top: 0, width: clip.cellW, height: clip.cellH })
        .webp({ quality: 92, alphaQuality: 100, effort: 4 }).toBuffer();
      const file = `${POSTER_DIR}/${id}-${sha8(data)}.webp`;
      writeFileSync(join(root, 'dist', file), data);
      posters[id] = file;
    }
  };
  await Promise.all(Array.from({ length: 4 }, worker));
  return Object.fromEntries(Object.entries(posters).sort(([a], [b]) => a.localeCompare(b)));
}

// Tệp nào thuộc tướng nào: lấy từ đường dẫn xuất hiện thật trong battle.html / index.html cuối cùng.
export function groupHeroFiles({ battle, host, slugs, ready = {}, mobileSwap = {}, exists }) {
  const inBattle = unique(battle.match(PATH_RE) || []).filter(exists);
  const inHost = unique(host.match(PATH_RE) || []).filter(exists);
  const sfx = unique([...battle.matchAll(/"([a-z0-9-]+\/[A-Za-z0-9_\-.\/]+\.(?:wav|mp3|m4a))"/g)].map(m => 'assets/audio/sfx/' + m[1])).filter(exists);
  const bySlug = {};
  const slot = slug => (bySlug[slug] ||= { face: [], look: [], detail: [], body: [], skill: [], ult: [] });
  // Bản thay thế (ready-v1, mobile) được thêm qua tệp gốc, không tính hai lần.
  const swapped = new Set([...Object.values(ready).flatMap(v => [v.desktop?.src, v.mobile?.src]), ...Object.values(mobileSwap).map(v => v.src)]);
  const pick = file => {
    if (ready[file]) {
      const desktop = ready[file].desktop?.src, mobile = ready[file].mobile?.src || desktop;
      return desktop && mobile && desktop !== mobile ? { d: desktop, m: mobile } : desktop || mobile || file;
    }
    return mobileSwap[file] ? { d: file, m: mobileSwap[file].src } : file;
  };
  for (const file of unique([...inBattle, ...inHost])) {
    const match = file.match(/^assets\/(characters|vfx)\/([^/]+)\/(.+)$/);
    const look = file.match(/^assets\/(?:ui\/skills\/(.+)-(?:basic|ultimate|passive)|audio\/voice-(.+)-hero)\.[a-z0-9]+$/);
    if (look && slugs.has(look[1] || look[2])) { slot(look[1] || look[2]).look.push(file); continue; }
    if (!match || !slugs.has(match[2]) || swapped.has(file)) continue;
    const [, kind, slug, name] = match, group = slot(slug);
    if (/^(roster-avatar|portrait|card|avatar|dialogue)/.test(name)) { group.face.push(file); continue; }
    if (/^detail-/.test(name)) { group.detail.push(file); continue; }
    if (!inBattle.includes(file)) continue;
    if (/ult/.test(name)) group.ult.push(pick(file));
    else if (kind === 'characters' && /^idle/.test(name)) group.body.push(pick(file));
    else group.skill.push(pick(file));
  }
  for (const file of sfx) {
    const slug = file.split('/')[3];
    if (slugs.has(slug)) slot(slug)[/ult/.test(file) ? 'ult' : 'skill'].push(file);
  }
  return bySlug;
}

export async function installAssetPack(root) {
  const dist = join(root, 'dist'), indexPath = join(dist, 'index.html');
  let host = readFileSync(indexPath, 'utf8');
  const battle = readFileSync(join(dist, 'battle.html'), 'utf8');
  const exists = file => existsSync(join(dist, file));
  const detail = readInlineJson(host, 'AUTHORED_DETAIL_IDLE');
  const posters = await buildDetailPosters(root, detail);

  const slugs = new Set(readdirSync(join(root, 'assets/characters'), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name));
  const ids = {};
  for (const slug of slugs) {
    const heroFile = join(root, 'assets/characters', slug, 'hero.json');
    const id = existsSync(heroFile) ? JSON.parse(readFileSync(heroFile, 'utf8')).id : null;
    ids[id || slug.replace(/-/g, '_')] = slug;
  }
  ids.ong_hang_pho = 'ong-pho';
  const groups = groupHeroFiles({ battle, host, slugs, exists,
    ready: readInlineJson(battle, '__HV_READY_ATLASES'),
    mobileSwap: readInlineJson(battle.replace('/* dinh-loi-mobile-v1 */', ''), '__HV_DINH_LOI_MOBILE_ATLASES') });
  // Lục Ảnh và Đình Lôi đứng chờ trong trận bằng các trang riêng, không gọi tấm idle gốc (riêng Lục Ảnh 24 MB).
  for (const slug of ['luc-anh', 'dinh-loi']) if (groups[slug]) groups[slug].body = [];
  const persistent = JSON.parse(readFileSync(join(dist, 'battle-persistent-packs.json'), 'utf8'));
  for (const [pack, slug] of [['luc-idle', 'luc-anh'], ['dinh-idle', 'dinh-loi'], ['dinh-shield', 'dinh-loi']]) {
    groups[slug]?.[pack === 'dinh-shield' ? 'skill' : 'body'].push(...(persistent[pack]?.pages || []).map(page => page.src));
  }

  // Ông Phở (bản trong trận) còn các tấm động tác nằm ngoài thư mục tướng.
  groups['ong-pho']?.skill.push(...[11, 12, 13, 14, 15].map(n => `assets/battle-runtime/embedded-${n}.png`).filter(exists));

  const files = [], index = new Map();
  const add = file => {
    if (typeof file !== 'string') return [add(file.d), add(file.m)];
    if (!index.has(file)) {
      const data = readFileSync(join(dist, file));
      index.set(file, files.length); files.push([file.slice('assets/'.length), data.length, sha8(data)]);
    }
    return index.get(file);
  };
  const shared = JSON.parse(readFileSync(join(root, 'src/ui/asset-pack-shared.json'), 'utf8'));
  const missing = Object.values(shared).flat().filter(file => !exists(file));
  // Danh sách chung chỉ để tải sẵn: hình bị đổi tên thì game vẫn tự tải, không chặn bản build của người khác.
  if (missing.length) console.warn('Asset pack: bỏ tệp không còn trong src/ui/asset-pack-shared.json: ' + missing.join(', '));
  for (const key of Object.keys(shared)) shared[key] = shared[key].filter(exists);
  const avatars = Object.values(groups).flatMap(group => group.face.filter(file => /\/roster-avatar-/.test(file)));
  // Màn treo máy vẽ vài tướng đời đầu bằng các trang nhỏ riêng, trong trận không dùng tới.
  const farm = {};
  for (const file of unique(host.match(PATH_RE) || [])) {
    const page = file.match(/^assets\/characters\/(?:(?:preparation-idle|campaign-(?:atk|vfx|run))-v1\/([^/]+)|([^/]+)\/campaign)\//);
    const slug = page && (page[2] || ids[page[1]] || page[1].replace(/_/g, '-'));
    if (slug && exists(file)) (farm[slug] ||= []).push(file);
  }
  const pack = {
    ui: unique([...shared.ui, ...avatars, ...Object.values(posters)]).map(add),
    battle: unique([...shared.battle, 'assets/../battle.html']).map(add),
    later: unique(shared.later).map(add),
    scenes: unique(battle.match(/assets\/battle\/backgrounds-v1\/[\w.-]+\.(?:png|webp)/g) || []).filter(exists).map(add),
    heroes: Object.fromEntries(Object.entries(ids).filter(([, slug]) => groups[slug]).sort(([a], [b]) => a.localeCompare(b)).map(([id, slug]) => {
      const group = groups[slug];
      return [id, { d: unique([...(detail[id] ? [detail[id].src] : group.detail), ...group.face.filter(file => /\/portrait-/.test(file)), ...group.look]).map(add),
        b: group.body.map(add), s: group.skill.map(add), u: group.ult.map(add), ...(farm[slug] && { f: farm[slug].map(add) }) }];
    })),
    files
  };
  pack.page = index.get('assets/../battle.html');
  const json = JSON.stringify(pack);
  writeFileSync(join(dist, 'asset-pack.json'), json);
  writeFileSync(join(dist, 'sw.js'), readFileSync(join(root, 'src/sw.js'), 'utf8'));

  if (host.includes('id="hv-asset-pack-js"')) throw new Error('Asset pack installed twice');
  const runtime = readFileSync(join(root, 'src/ui/asset-pack.js'), 'utf8');
  new Function(runtime);
  const script = `<script id="hv-asset-pack-js">window.HV_DETAIL_POSTER=${JSON.stringify(posters)};\n${runtime}</script>\n`;
  const at = host.indexOf('</head>');
  if (at < 0) throw new Error('Asset pack: head end missing');
  host = host.slice(0, at) + script + host.slice(at);
  writeFileSync(indexPath, host);
  const size = list => (list.flat().reduce((sum, i) => sum + files[i][1], 0) / 1048576).toFixed(1);
  console.log(`Asset pack: ${files.length} files, ${size(files.map((_, i) => i))} MB; ui ${size(pack.ui)} MB; posters ${Object.keys(posters).length}; manifest ${(json.length / 1024).toFixed(0)} KB`);
  return pack;
}

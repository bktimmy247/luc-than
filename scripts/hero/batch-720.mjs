// Batch integration of many 720p heroes, the way Kinh Ho Yeu was approved (owner 20/11/2026):
//   intake --res 720  ->  integrate-hero up to the portrait landmark (--stop-before build)
//   seam gate FAIL    ->  scan idle windows with the packager's own metric, repack ALL SIX states in one packager
//                         run with the idle window pinned (never repack idle alone: it gets its own scale and is
//                         drawn ~1.34x bigger than the other states), sync the owner-approved seam exception,
//                         zip, then integrate-hero --pack.
// SFX are handled inside integrate-hero (step 7 clip audio -> 7b Kiem The SKILLPACK -> Pixabay -> sfx-todo FAIL).
// Build, test and battle QA run ONCE for the whole batch afterwards (owner 19/11/2026).
//
//   node scripts/hero/batch-720.mjs --slugs a,b,c   (or --all)   [--ledger <json>] [--only-failed]
// Resumable: the ledger records each hero; a hero already PASS is skipped.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync, readdirSync, copyFileSync, rmSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(new URL('../..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const argv = process.argv.slice(2);
const arg = (k, d = null) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : d; };
const flag = k => argv.includes(k);
const PY = 'C:/lt/.venvs/pack/Scripts/python.exe';
const PACKS = 'C:/lt/packs', BRIEFS = 'C:/lt/briefs', WORK = 'C:/lt/packs/_batch720';
const PACKAGER = join(process.env.USERPROFILE || '', 'aicoworker', 'openclaw', 'skills', 'kiemthe-animation-packager', 'scripts');
const ledgerPath = resolve(arg('--ledger', join(WORK, 'ledger.json')));
mkdirSync(WORK, { recursive: true });

const ledger = existsSync(ledgerPath) ? JSON.parse(readFileSync(ledgerPath, 'utf8')) : { heroes: {} };
const save = () => writeFileSync(ledgerPath, JSON.stringify(ledger, null, 1) + '\n', 'utf8');
// Canonical intake labels -> staged file names; suffix classifier returns the canonical labels.
const LABEL = { idle: 'idle', run: 'run', 'fall-die': 'fall', hit: 'hit', atk: 'atk', ultimate: 'ulti', 'vfx-basic': 'vfxatk', 'vfx-ultimate': 'vfxulti' };
function labelFromClipSuffix(filename) {
  const stem=filename.toLowerCase().replace(/\.[^.]+$/, '');
  if(/(?:^|[-_])vfx[-_]?ult(?:imate)?$/.test(stem)) return 'vfx-ultimate';
  if(/(?:^|[-_])vfx[-_]?atk$/.test(stem)) return 'vfx-basic';
  const s=stem.split(/[-_]/).pop();
  if(s==='idle'||s==='run'||s==='hit'||s==='atk') return s;
  if(s==='die'||s==='fall'||s==='falldie') return 'fall-die';
  if(s==='ultimate'||s==='ulti'||s==='ult') return 'ultimate';
  return null;
}

let slugs = flag('--all') ? readdirSync(BRIEFS).filter(f => f.endsWith('.json')).map(f => f.replace(/\.json$/, '')).sort()
  : (arg('--slugs') || '').split(',').map(s => s.trim()).filter(Boolean);
if (!slugs.length) { console.error('usage: --slugs a,b | --all'); process.exit(2); }

function run(label, cmd, args, logFile) {
  const t0 = Date.now();
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8', maxBuffer: 256 << 20, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
  const out = `${r.stdout || ''}${r.stderr || ''}`;
  writeFileSync(logFile, `$ ${cmd} ${args.join(' ')}\n${out}\n[exit ${r.status}] ${Math.round((Date.now() - t0) / 1000)}s\n`, { flag: 'a' });
  return { ok: r.status === 0, out, sec: Math.round((Date.now() - t0) / 1000) };
}
const failedStep = out => (out.match(/^\[([a-z0-9-]+)\] FAIL/m) || [])[1] || null;
const latestDir = (base, prefix) => existsSync(base) ? readdirSync(base).filter(n => n.startsWith(prefix) && statSync(join(base, n)).isDirectory()).sort().map(n => join(base, n)).pop() : null;

for (const slug of slugs) {
  const rec = ledger.heroes[slug] || {};
  if (rec.status === 'PASS' && !flag('--redo')) { console.log(`= ${slug} already PASS`); continue; }
  if (flag('--only-failed') && rec.status !== 'FAIL') continue;
  const t0 = Date.now();
  const heroId = `hero_splus_${slug.replace(/-/g, '_')}`;
  const dir = join(WORK, slug); mkdirSync(dir, { recursive: true });
  const log = join(dir, 'run.log'); writeFileSync(log, `# ${slug} ${new Date().toISOString()}\n`);
  const set = (o) => { ledger.heroes[slug] = { ...ledger.heroes[slug], ...o, updatedAt: new Date().toISOString() }; save(); };
  set({ status: 'RUNNING', step: 'intake', heroId });
  console.log(`> ${slug}`);

  const brief = join(BRIEFS, `${slug}.json`);
  if (!existsSync(brief)) { set({ status: 'FAIL', step: 'brief', reason: 'no brief' }); continue; }
  // 1. stage the clips under the labels intake reads, then intake at 720p into the batch work folder
  const input = join(dir, 'input'); rmSync(input, { recursive: true, force: true }); mkdirSync(input, { recursive: true });
  const missing = [];
  const clipsDir = join(PACKS, slug, 'clips');
  const clipFiles = existsSync(clipsDir) ? readdirSync(clipsDir).filter(f => f.toLowerCase().endsWith('.mp4')) : [];
  const byLabel = new Map();
  for (const name of clipFiles) { const lab = labelFromClipSuffix(name); if (lab && !byLabel.has(lab)) byLabel.set(lab, name); }
  for (const state of Object.keys(LABEL)) {
    const name = byLabel.get(state), stagedLabel=LABEL[state];
    if (name) copyFileSync(join(clipsDir, name), join(input, `${stagedLabel}.mp4`)); else missing.push(state);
  }
  if (missing.length) { set({ status: 'FAIL', step: 'clips', reason: `missing clips: ${missing.join(',')}` }); continue; }
  // --files names the exact clips of this hero (its own folder). Without it intake applies the "newest clip per
  // label within 120 min" rule meant for the owner's inbox; Flow clips of one hero were downloaded hours apart.
  const staged = Object.values(LABEL).map(lab => join(input, `${lab}.mp4`));
  const intake = run('intake', 'node', ['scripts/hero/intake.mjs', '--slug', slug, '--res', '720', '--allow-reuse', '--out', WORK, '--files', ...staged], log);
  if (!intake.ok || !/INTAKE PASS/.test(intake.out)) { set({ status: 'FAIL', step: 'intake', reason: intake.out.trim().split(/\r?\n/).slice(-2).join(' | ') }); continue; }
  const manifest = join(WORK, slug, 'manifest.json'), bundle = join(WORK, slug, 'bundle.json');

  // 2. the standard pipeline up to the landmark gate
  set({ step: 'integrate' });
  let ih = run('integrate', 'node', ['scripts/integrate-hero.mjs', '--slug', slug, '--id', heroId, '--brief', brief,
    '--manifest', manifest, '--bundle', bundle, '--stop-before', 'build'], log);
  let fail = ih.ok ? null : failedStep(ih.out);

  // 3. seam gate failed: pin the idle window and repack all six states together
  if (fail === 'seam') {
    set({ step: 'seam-scan' });
    const scan = run('seam-scan', PY, ['scripts/hero/tmp-idle-window-scan.py', join(input, 'idle.mp4'), '--top', '6'], log);
    let top = [];
    try { top = JSON.parse(scan.out.trim().split(/\r?\n/).filter(l => l.startsWith('{')).pop()).top; } catch { top = []; }
    let passed = false;
    for (const [ratio, iou, s, e] of top.slice(0, 6)) {
      set({ step: `repack ${s}..${e} (scan ${ratio})` });
      const before = latestDir(join(WORK, slug, 'out'), `${slug}-6state-`);
      const rp = run('repack', PY, ['scripts/hero/pack-six-fixed-idle.py', '--manifest', manifest, '--start', String(s), '--end', String(e)], log);
      const pack = latestDir(join(WORK, slug, 'out'), `${slug}-6state-`);
      if (!rp.ok || !pack || pack === before) continue;
      const seam = run('seam', 'node', ['scripts/qa-idle-loop-seam.mjs', pack], log);
      if (!seam.ok) continue;
      run('sync-seam', PY, ['scripts/hero/tmp-sync-seam-override.py', pack], log);
      ih = run('integrate', 'node', ['scripts/integrate-hero.mjs', '--slug', slug, '--id', heroId, '--brief', brief,
        '--pack', pack, '--bundle', bundle, '--stop-before', 'build'], log);
      fail = ih.ok ? null : failedStep(ih.out);
      set({ idleWindow: `${s}..${e}`, pack });
      passed = true;
      break;
    }
    if (!passed) fail = 'seam';
  }
  const sec = Math.round((Date.now() - t0) / 1000);
  // The landmark is the LAST per-hero gate before build and needs eyes on the portrait grid; park the hero as
  // LANDMARK (nothing after it is skipped) and review all grids in one pass, then re-run the landmark check.
  if (fail === 'landmark') set({ status: 'LANDMARK', step: 'landmark', sec, reason: `review docs/qa/integrate/${slug}-portrait-grid.png` });
  else if (!fail && ih.ok) set({ status: 'PASS', step: 'ready-for-build', sec, reason: null });
  else set({ status: 'FAIL', step: fail || 'integrate', sec, reason: ih.out.trim().split(/\r?\n/).filter(Boolean).slice(-3).join(' | ').slice(0, 400) });
  console.log(`< ${slug} ${ledger.heroes[slug].status} ${ledger.heroes[slug].step} ${sec}s`);
}
const all = Object.entries(ledger.heroes);
console.log(`BATCH DONE: ${all.filter(([, r]) => r.status === 'PASS').length} PASS / ${all.filter(([, r]) => r.status === 'FAIL').length} FAIL`);

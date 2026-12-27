import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { RESOURCE_ICONS } from '../scripts/result-reward-icons.mjs';

const head = readFileSync('src/ui/folded/result-v7-head.html', 'utf8');
const body = readFileSync('src/ui/folded/result-v7-body.html', 'utf8');
const build = readFileSync('scripts/build-static.mjs', 'utf8');

function timeline() {
  const m = body.match(/\/\* TIMELINE_V7_BEGIN[^*]*\*\/\s*const TIMELINE=([\s\S]*?);?\s*\/\* TIMELINE_V7_END \*\//);
  assert.ok(m, 'timeline markers present');
  return Function(`return (${m[1]});`)();
}

test('build installs both v7 fragments last into battle.html', () => {
  assert.match(build, /fragment: 'result-v7-head\.html', id: 'hv-result-v7-css', at: 'head'/);
  assert.match(build, /fragment: 'result-v7-body\.html', id: 'hv-result-v7-js', at: 'body'/);
});

test('every v7 style rule is scoped to the v7 result screen', () => {
  const css = head.replace(/<\/?style[^>]*>/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  const selectors = [...css.matchAll(/(^|})\s*([^{}@]+)\{/g)].map((m) => m[2].trim()).filter((s) => !/^(from|to|\d+%)/.test(s));
  assert.ok(selectors.length > 10);
  for (const group of selectors) for (const sel of group.split(',')) assert.match(sel.trim(), /^#integratedResultV6\.irv-v7\b/, sel);
});

test('art the screen loads exists', () => {
  const paths = [...body.matchAll(/"(assets\/[^"]+\.(?:webp|png))"/g), ...head.matchAll(/url\(["']?(assets\/[^"')]+)["']?\)/g)].map((m) => m[1]);
  assert.ok(paths.length >= 4);
  for (const p of paths) assert.ok(existsSync(p), p);
});

test('timeline paces victory and defeat entrances', () => {
  const tl = timeline();
  for (const kind of ['victory', 'defeat']) {
    const steps = tl[kind];
    assert.ok(Array.isArray(steps) && steps.length >= 8, kind);
    const at = (el) => steps.find((s) => s.el === el);
    for (const el of ['flash', 'title', 'mvp', 'stats', 'items', 'actions']) assert.ok(at(el), `${kind} ${el}`);
    assert.ok(at('title').delay < at('mvp').delay && at('mvp').delay < at('items').delay && at('items').delay < at('actions').delay, `${kind} order`);
    assert.ok(at('actions').delay + at('actions').dur <= 3000, `${kind} buttons ready within 3 s`);
  }
});

test('backdrop is the battle arena and reward artwork follows its resource', () => {
  assert.match(body, /__HV_BATTLE_MAPS\?\.source\?\.\(\)/);
  assert.match(body, /sceneFallback:"assets\/battle\/backgrounds-v1\/[^"]+\.png"/);
  for (const id of ['mastery', 'playerXp', 'exp', 'shards']) assert.match(body, new RegExp(`\\b${id}:"assets/result-v7/icons/`), id);
  assert.ok(body.includes(`gold:"${RESOURCE_ICONS.gold}"`));
  assert.ok(body.includes(`gems:"${RESOURCE_ICONS.gems}"`));
  assert.doesNotMatch(body, /goldStage/);
  const expectedTips = {
    "campaign": "assets/result-v7/icons/tip-treo-may-d387c489.webp",
    "heroes": "assets/result-v7/icons/tip-tang-cap-c94eade3.webp",
    "summon": "assets/result-v7/icons/tip-chieu-mo-ac405e7e.webp",
    "forge": "assets/result-v7/icons/tip-trang-bi-3a695359.webp"
  };
  const initialTemplate = readFileSync('battle.html', 'utf8');
  for (const [nav, src] of Object.entries(expectedTips)) {
    assert.ok(body.includes(`${nav}:"${src}"`), nav);
    assert.ok(initialTemplate.includes(`data-nav="${nav}"><img src="${src}">`), nav);
    assert.ok(existsSync(src), src);
  }
  for (const kit of ['plaque', 'card', 'btn-red', 'btn-jade']) assert.match(head, new RegExp(`assets/ui/kit/ghd/${kit}\\.webp`), kit);
});

test('v7 keeps audio and rewards logic untouched', () => {
  assert.doesNotMatch(body, /HonVietSfx|new Audio|playbackRate|AudioContext/);
  assert.match(body, /__showIntegratedResultV6/);
  assert.match(body, /prefers-reduced-motion/);
});

test('titles are the 21/12 Alegreya SC bake and the files exist', () => {
  for (const key of ['titleVictory', 'titleDefeat']) {
    const m = body.match(new RegExp(`\\b${key}:"(assets/result-v7/title-[a-z-]+-[0-9a-f]{8}\\.webp)"`));
    assert.ok(m, key);
    assert.ok(existsSync(m[1]), m[1]);
  }
  assert.doesNotMatch(body, /title-chien-thang-5af004f1|title-that-bai-24655acf/, 'old Lobster titles gone');
});

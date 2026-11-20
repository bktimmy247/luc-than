import { readdirSync } from 'node:fs';
const files = readdirSync('C:/lt/packs/huong-hoa-vo-dau-tang/clips');
const LABEL = { idle: 'idle', run: 'run', 'fall-die': 'fall', hit: 'hit', atk: 'atk', ultimate: 'ulti', 'vfx-basic': 'vfxatk', 'vfx-ultimate': 'vfxulti' };
const f = filename => {
  const stem = filename.toLowerCase().replace(/\.[^.]+$/, '');
  if (/(?:^|[-_])vfx[-_]?ult(?:imate)?$/.test(stem)) return 'vfx-ultimate';
  if (/(?:^|[-_])vfx[-_]?atk$/.test(stem)) return 'vfx-basic';
  const s = stem.split(/[-_]/).pop();
  if (['idle','run','hit','atk'].includes(s)) return s;
  if (['die','fall','falldie'].includes(s)) return 'fall-die';
  if (['ultimate','ulti','ult'].includes(s)) return 'ultimate';
  return null;
};
const staged=new Map();
for (const n of files) {const state=f(n); const label=state&&LABEL[state]; if(label) staged.set(state,label); console.log(n,'-> state',state,'staged',label);}
console.log('complete:',Object.keys(LABEL).every(k=>staged.has(k)));

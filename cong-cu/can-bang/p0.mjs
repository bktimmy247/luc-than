// Only the code bugs: duplicate kits (Tiểu Linh, Lăng Nguyệt), taunt must not shrink an area ultimate to one target. + PR 624 shield 35%
import {fixDuplicates,once} from './p1.mjs';import {readFileSync} from 'node:fs';
const [[A,B]]=JSON.parse(readFileSync(new URL('./out/taunt.json',import.meta.url),'utf8')).raw;
export const tauntFix=s=>once(s,A,B);
export const lnOnce=s=>s.split("        if(st>=MAX&&alive(t)&&alive(actor)){\n          damage(actor,t,{multiplier:.8").join("        if(st>=MAX&&alive(t)&&alive(actor)&&actor.splus.memory.tatRound!==round){actor.splus.memory.tatRound=round;\n          damage(actor,t,{multiplier:.8");
export const battle=s=>once(tauntFix(lnOnce(fixDuplicates(s))),"actor.maxHp*.15,{turns:2});emit('thiGiap'","actor.maxHp*.35,{turns:2});emit('thiGiap'");

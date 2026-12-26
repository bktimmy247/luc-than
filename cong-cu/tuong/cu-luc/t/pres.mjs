import {readFileSync as r,writeFileSync as w} from 'node:fs';const R='/home/claude/luc-than/';
const {loadHeroPresentations}=await import(R+'scripts/hero-presentation-registry.mjs');const L=r(R+'battle.html','utf8').split('\n');const i=L.findIndex(l=>/HERO_PRESENTATIONS\s*=/.test(l)&&l.includes('"profiles"'));
const m=/^(.*?HERO_PRESENTATIONS\s*=\s*(?:Object\.freeze\()?)(\{.*\})(\)?;.*)$/.exec(L[i]);const old=JSON.parse(m[2]),nw=JSON.parse(JSON.stringify(loadHeroPresentations()));
for(const k of Object.keys(nw)){const a=old[k],b=nw[k];if(typeof b==='object')console.log(k,'mới',Object.keys(b).filter(x=>!(x in a)),'đổi',Object.keys(b).filter(x=>x in a&&JSON.stringify(a[x])!==JSON.stringify(b[x])),'mất',Object.keys(a).filter(x=>!(x in b)));}
L[i]=m[1]+JSON.stringify(nw)+m[3];w(R+'battle.html',L.join('\n'));

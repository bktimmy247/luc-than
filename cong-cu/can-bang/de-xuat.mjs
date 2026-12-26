// draft 8 = draft 6 skill numbers, a few more trims on the outliers, and base stats from tune/<n>.json
import {readFileSync} from 'node:fs';
process.env.SIM_VAR=JSON.stringify({P:{thoBasic:.025,thoUlt:[.015,.009,.009,.015,.024],ngauShield:.06,dinhShield:.06,nguyetRage:15,nguyetHeal:.4,mirrorHeal:.3,tieuHeal:.06,thaiShield:.08,dienShield:.08,daShield:.06,daDiepDown:.03,huongShield:.06,thoReflect:.08,thoShield:.05,hauShield:.05,beAnPassiveShield:.04,...(process.env.SIM_P?JSON.parse(process.env.SIM_P):{})}});
const m=await import('./p6.mjs');import {once} from './p1.mjs';
// bug: an older S+ hero that is disarmed and short of rage has no legal action and the battle freezes; let the existing skip-turn path take it
export const battle=s=>once(m.battle(s),'if(isAuthoredHero(actor)&&!state.locked&&state.mode===','if(!state.locked&&state.mode==='),host=m.host,P=m.P;
export const stats=JSON.parse(readFileSync(process.env.SIM_STATS||new URL('./chi-so-de-xuat.json',import.meta.url)));

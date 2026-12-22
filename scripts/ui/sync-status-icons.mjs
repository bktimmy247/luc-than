// Copies the status-icon owner (src/render/combat-status-presentation.mjs) into battle.html.
// Usage: node scripts/ui/sync-status-icons.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { STATUS_ICON_ATLAS, combatStatusIconType, combatStatusLane, drawCombatStatusLane } from '../../src/render/combat-status-presentation.mjs';

const BEGIN='  /* HV_STATUS_ICONS_V2 begin: generated from src/render/combat-status-presentation.mjs by scripts/ui/sync-status-icons.mjs */\n';
const END='  /* HV_STATUS_ICONS_V2 end */\n';
export const statusIconBlock=()=>BEGIN
 +`  const STATUS_ICON_ATLAS = Object.freeze(${JSON.stringify(STATUS_ICON_ATLAS)});\n`
 +'  const STATUS_ICON_IMAGE = new Image(); STATUS_ICON_IMAGE.decoding = "async"; STATUS_ICON_IMAGE.src = STATUS_ICON_ATLAS.src;\n'
 +[combatStatusIconType,combatStatusLane,drawCombatStatusLane].map(fn=>'  '+fn.toString()+'\n').join('')+END;
export function syncStatusIcons(html){
 const from=html.indexOf(BEGIN),to=html.indexOf(END,from);
 if(from<0||to<0)throw new Error('HV_STATUS_ICONS_V2 markers missing in battle.html');
 return html.slice(0,from)+statusIconBlock()+html.slice(to+END.length);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const path=fileURLToPath(new URL('../../battle.html',import.meta.url)),html=readFileSync(path,'utf8'),next=syncStatusIcons(html);
 if(next===html)console.log('status icons: battle.html is in sync');
 else if(process.argv.includes('--check')){console.error('status icons: battle.html is stale, run node scripts/ui/sync-status-icons.mjs');process.exit(1);}
 else{writeFileSync(path,next);console.log('status icons: battle.html updated');}
}

import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

export function replaceOne(text, before, after) {
  if (text.split(before).length !== 2) throw new Error('Roster enemy/size anchor missing or ambiguous: ' + before.slice(0, 80));
  return text.replace(before, after);
}
export async function poseRegistration(bytes) {
  const { data, info } = await sharp(bytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const cellW = info.width / 4, cellH = info.height / 2;
  if (cellW < 1 || cellH < 1) throw new Error('Roster pose grid changed');
  const poses = Array.from({ length: 4 }, (_, column) => {
    // Largest connected silhouette excludes fragments of neighbouring sheet cells.
    const left=Math.ceil(column*cellW),width=Math.floor((column+1)*cellW)-left,height=Math.floor(cellH);
    const visited=new Uint8Array(width*height);let largest=0,top=height,bottom=-1;
    const opaque=(x,y)=>data[(y*info.width+left+x)*4+3]>100;
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const index=y*width+x;if(visited[index]||!opaque(x,y))continue;
      const stack=[index];visited[index]=1;let count=0,lo=y,hi=y;
      while(stack.length){const n=stack.pop(),cy=Math.floor(n/width),cx=n%width;count++;lo=Math.min(lo,cy);hi=Math.max(hi,cy);
        for(const [nx,ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]){
          if(nx<0||nx>=width||ny<0||ny>=height)continue;const next=ny*width+nx;
          if(!visited[next]&&opaque(nx,ny)){visited[next]=1;stack.push(next);}
        }
      }
      if(count>largest){largest=count;top=lo;bottom=hi;}
    }
    if (bottom < top) throw new Error('Empty roster pose');
    return { body: bottom - top + 1, foot: bottom + 1 };
  });
  return { cellW, cellH, poses };
}
function rendererEnd(html, start) {
  let end = html.indexOf('{', start), depth = 0, quote = '', comment = '';
  for (; end < html.length; end++) {
    const char=html[end],next=html[end+1];
    if(comment==='line'){if(char==='\n')comment='';continue;}
    if(comment==='block'){if(char==='*'&&next==='/'){comment='';end++;}continue;}
    if(quote){if(char==='\\'){end++;continue;}if(char===quote)quote='';continue;}
    if(char==='/'&&next==='/'){comment='line';end++;continue;}
    if(char==='/'&&next==='*'){comment='block';end++;continue;}
    if(char==='"'||char==="'"||char==='`'){quote=char;continue;}
    if(char==='{')depth++;
    if(char==='}'&&--depth===0){end++;break;}
  }
  if(depth!==0)throw new Error('Unclosed roster renderer');
  return end;
}
export function patchRosterBattle(html, registrations) {
  if (html.includes('/* HV_ROSTER_ENEMIES_SIZE_V1 */')) return html;
  const start = html.indexOf('  function drawGeneratedHero(context, unit, time, progress) {');
  if (start < 0) throw new Error('Generated roster renderer boundary missing');
  // Replace only this function. Readiness/visibility owners inject declarations
  // between it and drawUnit, so drawUnit is not a safe replacement boundary.
  const end = rendererEnd(html, start);
  const runtime = `  /* HV_ROSTER_ENEMIES_SIZE_V1 */
  const ROSTER_POSE_REGISTRATION=${JSON.stringify(registrations)};
  function drawGeneratedHero(context,unit,time,progress){
    // Always use our roster row. Slot, side and duplicate role do not change identity.
    const image=POSE_ATLASES[unit.archetype],pack=ROSTER_POSE_REGISTRATION[unit.archetype];
    if(!pack||!image?.complete||image.naturalWidth<1)return false;
    const column=unit.state==='run'?1:unit.state==='attack'?2:0;
    const release=unit.state==='attack'?Core.clamp((progress-.4)/.14,0,1):0;
    // Keep the idle body's source-pixel density for the whole action. A crouch
    // or extended weapon changes the silhouette, not the actor's stature.
    // The outer owner may already have scaled an unavailable authored hero.
    // This painter supplies its own body reference; retain only viewport/depth.
    const scale=BATTLE_HERO_BODY_HEIGHT/(pack.poses[0].body*battleHeroVisualScale(unit));
    const paint=(col,alpha)=>{if(alpha<=0)return;const pose=pack.poses[col];
      context.save();context.globalAlpha*=alpha;
      context.drawImage(image,col*pack.cellW,0,pack.cellW,pose.foot,-pack.cellW*scale/2,-pose.foot*scale,pack.cellW*scale,pose.foot*scale);
      context.restore();};
    if(release>0){paint(column,1-release);paint(3,release);}else paint(column,1);
    return true;
  }

`;
  html = html.slice(0, start) + runtime + html.slice(end);
  const unitStart = html.indexOf('  function drawUnit(context, unit, time) {');
  if (unitStart < 0) throw new Error('Procedural roster renderer boundary missing');
  const unitEnd = rendererEnd(html, unitStart);
  const unitSource = html.slice(unitStart, unitEnd);
  const normalizedUnit = replaceOne(unitSource, '    context.strokeStyle = "#2b2520";', `    // The final body fallback uses the shared skeleton's skull-to-sole height.
    // Translate in source units after scaling so its +0.5 sole lands at zero.
    const proceduralScale=BATTLE_HERO_BODY_HEIGHT/PROCEDURAL_HERO_BODY.height/battleHeroVisualScale(unit);
    context.scale(proceduralScale,proceduralScale);
    context.translate(0,-PROCEDURAL_HERO_BODY.footOffsetY);
    context.strokeStyle = "#2b2520";`);
  html = html.slice(0, unitStart) + normalizedUnit + html.slice(unitEnd);
  // Old hunt inferencer can recognize legacy instance IDs even after roster conversion.
  html = replaceOne(html, 'if (unit && typeof honVietDrawHuntUnit === "function") {',
    'if (unit && (!unit.sourceId || unit.huntForm || (typeof honVietInferHuntForm === "function" && honVietInferHuntForm(unit))) && typeof honVietDrawHuntUnit === "function") {');
  return html;
}
export function patchRosterEnemySlots(host) {
  if(host.includes('/* HV_ENEMY_SLOT_IDENTITY_V1 */'))return host;
  return replaceOne(host,
    'const identity = safeText(entry.unit?.sourceHeroId || entry.unit?.heroId || entry.unit?.id, entry.unit?.uid);',
    '/* HV_ENEMY_SLOT_IDENTITY_V1 */\n      const identity = team === "enemy" ? `enemy-slot:${entry.slot}` : safeText(entry.unit?.sourceHeroId || entry.unit?.heroId || entry.unit?.id, entry.unit?.uid);');
}
export async function installRosterEnemiesSize(root) {
  const out = join(root, 'dist'), registrations = {};
  const roles = { guardian:'05',ranger:'06',healer:'07',striker:'08',duelist:'09',mystic:'10' };
  for (const [role, id] of Object.entries(roles)) registrations[role] = await poseRegistration(readFileSync(join(out, 'assets/battle-runtime/embedded-' + id + '.webp')));
  const battlePath = join(out, 'battle.html');
  writeFileSync(battlePath, patchRosterBattle(readFileSync(battlePath, 'utf8'), registrations));
  const hostPath = join(out, 'index.html'); let host = readFileSync(hostPath, 'utf8');
  const domain = readFileSync(join(root, 'src/domain/combat/roster-enemies.mjs'), 'utf8').replace(/^export /gm, '');
  const rosterRuntime = `\n/* HV_ROSTER_ENEMIES_V1 */\n${domain}\nconst HV_STORY_BOSS_RE=/S\u01a1n T\u1eb7c \u0110\u1ea7u \u0110\u1ea3ng|H\u1ed9 Ph\u00e1p Ba \u0110\u1ea7u|Th\u1ee7y Tr\u1ea1i Ch\u00faa|Cua Ho\u00e0ng \u0110\u1ebf|H\u01b0\u01a1ng Ch\u1ee7|Gi\u00e1m \u0110\u1ed1c M\u00e1y \u1ea4p M\u01a1|Thi\u00ean \u1ea2nh|Khaos|Ng\u01b0\u1eddi G\u00e1c M\u1ed9ng/;\nfunction gameRosterEnemy(def,seed){if(def&&def.id==='huntboss'&&def.huntForm)return def;/* boss c\u1ed1t truy\u1ec7n c\u00f3 animation clip gi\u1eef h\u00ecnh ri\u00eang (owner 10/11) */if(def&&HV_STORY_BOSS_RE.test(String(def.name||''))){const id=String(def.sourceHeroId||def.heroId||def.sourceId||def.id||'').replace(/^hero_splus_/,'').replace(/-/g,'_');if(OFFICIAL_ROSTER_12_IDS.includes(id)&&DATA.heroes[id]&&!npcStandIn(id,DATA.heroes))return {...def,sourceHeroId:id,huntForm:null};return {...def,huntForm:'story_boss'};}/* boss Săn Boss giữ hình riêng (owner 09/11) */return rosterEnemy(def,Object.fromEntries(OFFICIAL_ROSTER_12_IDS.filter(id=>DATA.heroes[id]).map(id=>[id,DATA.heroes[id]])),seed);}\n`;
  host = replaceOne(host, 'function makeCombatant(def, side, isHero){ const st=def.stats;', rosterRuntime + 'function makeCombatant(def, side, isHero){ if(side===\'foe\')def=gameRosterEnemy(def); const st=def.stats;');
  host = replaceOne(host, 'sourceHeroId:def.sourceHeroId||def.heroId||def.id, name:def.name,', 'sourceHeroId:def.sourceHeroId||def.heroId||def.id, rosterEnemy:!!def.rosterEnemy, name:def.name,');
  host = replaceOne(host, 'progression: heroBattleProgression(sourceId),', 'progression: team === "enemy" && combatant.rosterEnemy ? null : heroBattleProgression(sourceId),');
  host = replaceOne(host, 'huntForm: combatant.huntForm || null,', 'huntForm: combatant.rosterEnemy ? null : (combatant.huntForm || null),');
  host = replaceOne(host, 'level: combatant.lv||heroLevel(sourceId)||1,', 'level: combatant.lv||(combatant.rosterEnemy?1:heroLevel(sourceId))||1,');
  host = replaceOne(host, 'stars: combatant.stars||heroStars(sourceId)||1,', 'stars: combatant.stars||(combatant.rosterEnemy?1:heroStars(sourceId))||1,');
  host = replaceOne(host, 'const enemies = encounter.map(enemy => ({', 'const enemies = encounter.map((enemy,index) => gameRosterEnemy(enemy,sceneState.checkpoint.battleId+\':\'+index)).map(enemy => ({');
  // Repeated roster identities are still separate enemy slots, not one deduplicated hero.
  const filterStart = host.indexOf('archetype: inferArchetype(enemy), enemy: true })).filter(enemy => {');
  const filterEnd = host.indexOf('}).slice(0, 6);', filterStart);
  if(filterStart<0||filterEnd<0)throw new Error('Preparation dedup boundary missing');
  host = host.slice(0,filterStart) + 'archetype: inferArchetype(enemy), enemy: true })).slice(0, 6);' + host.slice(filterEnd + '}).slice(0, 6);'.length);
  // Preparation and battle select the same identity seed.
  host = host.replace('gameRosterEnemy(enemy,sceneState.checkpoint.battleId+\':\'+index)', 'gameRosterEnemy(enemy)');
  const specs = {};
  const roleIds = {lac_yen:'ranger',cung_thu_tre:'ranger',co_dao_ganh_hoi:'duelist',phong_tu:'duelist',thuy_nuong_roi_nuoc:'mystic',hong_lien_dao_nuong:'striker',thach_quyen:'striker',to_diep:'duelist'};
  for(const [id,role] of Object.entries(roleIds)){const pack=registrations[role],pose=pack.poses[0];specs[id]={src:'assets/battle-runtime/embedded-'+roles[role]+'.webp',frames:1,cols:4,cellW:pack.cellW,cellH:pose.foot,ms:1000,pivot:pack.cellW/2,foot:pose.foot,body:pose.body};}
  host = replaceOne(host, 'function preparationSpriteFor(pick, time) {', 'Object.assign(spriteSpecs,'+JSON.stringify(specs)+');\nfunction preparationSpriteFor(pick, time) {');
  host = replaceOne(host, "function drawCampaignFarm(ctx, farm, w, h, layer = 'effects') {", `
// Ambient enemies use the same roster bodies as formation/combat.
CAMPAIGN_CHAPTER_WORLDS.forEach((world,index)=>{const id=['lac_yen','co_dao_ganh_hoi','thuy_nuong_roi_nuoc','hong_lien_dao_nuong','to_diep','cung_thu_tre'][index],spec=spriteSpecs[id];world.monster={...spec,heroId:id,width:spec.cellW,height:spec.cellH,motion:'step'};});
function drawCampaignFarm(ctx, farm, w, h, layer = 'effects') {`);
  host = replaceOne(host, 'ctx.drawImage(image,-monster.pivot*scale,-monster.foot*scale,monster.width*scale,monster.height*scale);ctx.restore();', 'ctx.drawImage(image,0,0,monster.cellW,monster.cellH,-monster.pivot*scale,-monster.foot*scale,monster.width*scale,monster.height*scale);ctx.restore();');
  writeFileSync(hostPath, patchRosterEnemySlots(host));
}


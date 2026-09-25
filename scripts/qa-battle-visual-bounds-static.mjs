import sharp from 'sharp';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root=process.cwd();
const out=resolve(root,'dist','qa-layout');
mkdirSync(out,{recursive:true});
const html=readFileSync(resolve(root,'dist','battle.html'),'utf8');

const specs={
  linhDong:{id:'hero_splus_linh_dong',file:'assets/characters/linh-dong/idle-atlas.webp',frames:96,cols:8,cellW:480,cellH:440,drawW:477,drawH:440,baseline:64,renderer:'splus'},
  bachDien:{id:'hero_splus_bach_dien',file:'assets/characters/bach-dien/idle-atlas.webp',frames:32,cols:6,cellW:480,cellH:440,drawW:477,drawH:440,baseline:64,renderer:'splus'},
  lucAnh:{id:'luc_anh',file:'assets/characters/luc-anh/idle-rgba-v1-battle-atlas.webp',frames:96,cols:8,cellW:240,cellH:240,drawW:330,drawH:330,baseline:48,renderer:'legacy'},
  dinhLoi:{id:'dinh_loi',file:'assets/characters/dinh-loi/idle-atlas.png',frames:64,cols:8,cellW:480,cellH:270,drawW:620,drawH:348,baseline:42,renderer:'legacy'}
};

const median=a=>{const b=[...a].sort((x,y)=>x-y);return b.length?b[Math.floor(b.length/2)]:0;};
async function atlasBounds(spec){
  const {data,info}=await sharp(resolve(root,spec.file)).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const rows=[];
  for(let frame=0;frame<spec.frames;frame++){
    const fx=(frame%spec.cols)*spec.cellW, fy=Math.floor(frame/spec.cols)*spec.cellH;
    let left=spec.cellW,top=spec.cellH,right=-1,bottom=-1;
    for(let y=0;y<spec.cellH;y++){
      let p=((fy+y)*info.width+fx)*4+3;
      for(let x=0;x<spec.cellW;x++,p+=4){
        if(data[p]<=16)continue;
        if(x<left)left=x;if(x>right)right=x;if(y<top)top=y;if(y>bottom)bottom=y;
      }
    }
    if(right<left)continue;
    const b={frame,left,top,right:right+1,bottom:bottom+1};
    b.sourceWidth=b.right-b.left;b.sourceHeight=b.bottom-b.top;
    b.localLeft=-spec.drawW/2+(b.left/spec.cellW)*spec.drawW;
    b.localRight=-spec.drawW/2+(b.right/spec.cellW)*spec.drawW;
    b.localTop=-spec.drawH+spec.baseline+(b.top/spec.cellH)*spec.drawH;
    b.localBottom=-spec.drawH+spec.baseline+(b.bottom/spec.cellH)*spec.drawH;
    b.visibleWidth=b.localRight-b.localLeft;b.visibleHeight=b.localBottom-b.localTop;
    rows.push(b);
  }
  const h=rows.map(r=>r.visibleHeight),w=rows.map(r=>r.visibleWidth);
  const pick=rows[Math.floor(rows.length/2)]||rows[0];
  return {framesMeasured:rows.length,medianVisibleWidth:median(w),medianVisibleHeight:median(h),
    minVisibleWidth:Math.min(...w),maxVisibleWidth:Math.max(...w),minVisibleHeight:Math.min(...h),maxVisibleHeight:Math.max(...h),
    frame0:rows.find(r=>r.frame===0)||rows[0],representative:pick,all:rows};
}
const visuals={};
for(const [key,spec] of Object.entries(specs)) visuals[key]=await atlasBounds(spec);

function seedScale(id){
  const sourceSeed=Array.from(String(id||'')).reduce((acc,ch)=>((acc*33)^ch.charCodeAt(0))>>>0,5381);
  return 0.94+(sourceSeed%13)/100;
}
function canvasForViewport(width,height){
  if(width<=600)return {width,height:Math.max(560,height-105)};
  const aspectHeight=width/(16/8.7);
  return {width,height:Math.min(aspectHeight,height*0.66,680)};
}
function worldView(width,height){
  const c=canvasForViewport(width,height);
  const scale=Math.max(c.width/1600,c.height/870);
  const ox=(c.width-1600*scale)/2,oy=(c.height-870*scale)/2;
  return {canvas:c,scale,ox,oy,crop:{left:-ox/scale,right:(c.width-ox)/scale,top:-oy/scale,bottom:(c.height-oy)/scale}};
}
const baseline={
  player:[{x:650,y:340},{x:650,y:520},{x:650,y:700},{x:470,y:340},{x:470,y:520},{x:470,y:700}],
  enemy:[{x:950,y:340},{x:950,y:520},{x:950,y:700},{x:1130,y:340},{x:1130,y:520},{x:1130,y:700}]
};
function runtimeScale(spec,y,width){
  const depth=0.83+(y-290)/1500;
  if(spec.renderer==='splus') return depth*(width<600?0.52:0.74);
  return depth*(width<600?0.57:0.74)*seedScale(spec.id);
}
function screenBox(spec,bounds,pos,viewport){
  const view=worldView(viewport.width,viewport.height);
  const char=runtimeScale(spec,pos.y,viewport.width);
  const local={left:pos.x+bounds.localLeft*char,right:pos.x+bounds.localRight*char,top:pos.y+bounds.localTop*char,bottom:pos.y+bounds.localBottom*char};
  const screen={left:view.ox+local.left*view.scale,right:view.ox+local.right*view.scale,top:view.oy+local.top*view.scale,bottom:view.oy+local.bottom*view.scale};
  return {world:local,screen:{...screen,width:screen.right-screen.left,height:screen.bottom-screen.top},charScale:char,view};
}
const viewports=[{width:390,height:844},{width:393,height:852},{width:430,height:932},{width:1280,height:800}];
const measurements=[];
for(const vp of viewports){
  const view=worldView(vp.width,vp.height);
  const row={
    viewport:vp,canvas:view.canvas,worldScale:view.scale,worldCrop:view.crop,
    baselineFormation:baseline,
    anchorInsideCrop:{
      player:baseline.player.map(p=>p.x>=view.crop.left&&p.x<=view.crop.right&&p.y>=view.crop.top&&p.y<=view.crop.bottom),
      enemy:baseline.enemy.map(p=>p.x>=view.crop.left&&p.x<=view.crop.right&&p.y>=view.crop.top&&p.y<=view.crop.bottom)
    },
    comparison:{}
  };
  const samples=[['linhDong',baseline.player[0]],['lucAnh',baseline.player[1]],['bachDien',baseline.player[2]],['dinhLoi',baseline.player[4]]];
  for(const [key,pos] of samples)row.comparison[key]=screenBox(specs[key],visuals[key].frame0,pos,vp);
  measurements.push(row);
}

async function renderSprite(spec,frame,scale){
  const sx=(frame%spec.cols)*spec.cellW,sy=Math.floor(frame/spec.cols)*spec.cellH;
  return sharp(resolve(root,spec.file)).extract({left:sx,top:sy,width:spec.cellW,height:spec.cellH})
    .resize({width:Math.max(1,Math.round(spec.drawW*scale)),height:Math.max(1,Math.round(spec.drawH*scale)),fit:'fill'})
    .png().toBuffer();
}
async function comparisonPng(){
  const width=390,height=739,ground=650;
  const canvas=sharp({create:{width,height,channels:4,background:{r:11,g:36,b:36,alpha:1}}});
  const overlays=[];
  const keys=['linhDong','lucAnh','bachDien'];
  const centers=[75,195,315];
  for(let i=0;i<keys.length;i++){
    const key=keys[i],spec=specs[key];
    const depth=0.83+(520-290)/1500;
    const scale=(spec.renderer==='splus'?0.52:0.57*seedScale(spec.id))*depth*(height/870);
    const buf=await renderSprite(spec,0,scale);
    const meta=await sharp(buf).metadata();
    overlays.push({input:buf,left:Math.round(centers[i]-meta.width/2),top:Math.round(ground-meta.height+spec.baseline*scale)});
  }
  const labels=`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <style>text{font-family:Arial,sans-serif;fill:#fff;font-weight:700;font-size:13px}.small{font-size:10px;fill:#d9c797}</style>
    <line x1="0" y1="${ground}" x2="${width}" y2="${ground}" stroke="#d9a842" stroke-width="1"/>
    <text x="75" y="30" text-anchor="middle">Linh Dong</text><text class="small" x="75" y="46" text-anchor="middle">S+ scale 0.52</text>
    <text x="195" y="30" text-anchor="middle">Luc Anh</text><text class="small" x="195" y="46" text-anchor="middle">reference legacy</text>
    <text x="315" y="30" text-anchor="middle">Bach Dien</text><text class="small" x="315" y="46" text-anchor="middle">S+ scale 0.52</text>
  </svg>`;
  overlays.push({input:Buffer.from(labels),left:0,top:0});
  await canvas.composite(overlays).png().toFile(join(out,'baseline-visible-comparison.png'));
}
await comparisonPng();

const report={
  baseline:'12e888a52ceaa7bdf58903599d2752fe456e2581',
  method:'Decoded RGBA atlas alpha (>16), exact authored draw rectangles and runtime depth/global scale; CSS battle viewport rules from built dist/battle.html.',
  builtScaleEvidence:{
    genericPortrait057:/innerWidth < 600 \? 0\.57 : 0\.74/.test(html),
    splusPortrait052:(html.match(/innerWidth<600\?0\.52:0\.74/g)||[]).length,
    referencePatch:/HV_REFERENCE_COMBAT_PRESENTATION_V1/.test(html)
  },
  specs:Object.fromEntries(Object.entries(specs).map(([k,v])=>[k,v])),
  visuals:Object.fromEntries(Object.entries(visuals).map(([k,v])=>[k,{...v,all:undefined}])),
  measurements
};
writeFileSync(join(out,'baseline-measure.json'),JSON.stringify(report,null,2));
console.log('BATTLE_LAYOUT_STATIC_REPORT '+JSON.stringify({
  visuals:Object.fromEntries(Object.entries(report.visuals).map(([k,v])=>[k,{medianVisibleWidth:v.medianVisibleWidth,medianVisibleHeight:v.medianVisibleHeight,minVisibleWidth:v.minVisibleWidth,maxVisibleWidth:v.maxVisibleWidth,minVisibleHeight:v.minVisibleHeight,maxVisibleHeight:v.maxVisibleHeight,frame0:v.frame0}])),
  measurements:report.measurements.map(m=>({viewport:m.viewport,canvas:m.canvas,worldCrop:m.worldCrop,comparison:Object.fromEntries(Object.entries(m.comparison).map(([k,v])=>[k,{screen:v.screen,charScale:v.charScale}]))}))
}));
console.log('Battle layout static QA written to dist/qa-layout');


// GENERIC_POSE_REFERENCE: roster-standard authored pose atlas, not a special hero.
const genericMeta=await sharp(resolve(root,'assets/battle-runtime/embedded-05.webp')).metadata();
const genericSpec={id:'generic_guardian',file:'assets/battle-runtime/embedded-05.webp',frames:8,cols:4,cellW:genericMeta.width/4,cellH:genericMeta.height/2,drawH:232,baseline:5,renderer:'legacy'};
genericSpec.drawW=genericSpec.drawH*(genericSpec.cellW/genericSpec.cellH);
const genericVisual=await atlasBounds(genericSpec);
console.log('GENERIC_POSE_REFERENCE '+JSON.stringify({spec:genericSpec,visual:{medianVisibleWidth:genericVisual.medianVisibleWidth,medianVisibleHeight:genericVisual.medianVisibleHeight,minVisibleWidth:genericVisual.minVisibleWidth,maxVisibleWidth:genericVisual.maxVisibleWidth,minVisibleHeight:genericVisual.minVisibleHeight,maxVisibleHeight:genericVisual.maxVisibleHeight,frame0:genericVisual.frame0}}));

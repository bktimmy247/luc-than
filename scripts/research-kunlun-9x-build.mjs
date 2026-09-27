import { writeFileSync, mkdirSync } from 'node:fs';

const PAKS = [
  { name:'update01.pak', id:'1rt9XZGEAg792qqcNGrHtCRnl4pEph47q' },
  { name:'image_4.pak', id:'14CP1ZC22glEOsjfsForKrZbS0tfY9_0r' },
];
const TARGETS = [
  { label:'kunlun_9x_state', hash:0xbd558d71, path:'\\\\image\\\\effect\\\\fightskill\\\\kunlun\\\\kl_10_klzd_a.spr' },
  { label:'kunlun_9x_impact', hash:0xd24a4c6a, path:'\\\\image\\\\effect\\\\fightskill\\\\public\\\\rage_earth_c2.spr' },
];

mkdirSync('dist',{recursive:true});
function u32(b,o){return b.readUInt32LE(o)}
async function fetchRange(id, offset, size, label){
  const url='https://drive.usercontent.google.com/download?id='+id+'&export=download&confirm=t';
  const end=offset+size-1;
  const r=await fetch(url,{redirect:'follow',headers:{Range:`bytes=${offset}-${end}`,'User-Agent':'Mozilla/5.0 kunlun-vfx-research'}});
  if(!r.ok) throw new Error(`${label}: HTTP ${r.status}`);
  const b=Buffer.from(await r.arrayBuffer());
  if(b.length!==size) throw new Error(`${label}: expected ${size} got ${b.length}; range=${r.headers.get('content-range')}`);
  return b;
}
const out={status:'KUNLUN_9X_PAK_SCAN',targets:TARGETS,paks:[]};
for(const pak of PAKS){
  const head=await fetchRange(pak.id,0,32,pak.name+'/header');
  if(head.toString('latin1',0,4)!=='PACK') throw new Error(pak.name+': not PACK');
  const count=u32(head,4), indexOffset=u32(head,8), dataOffset=u32(head,12), indexCrc=u32(head,16);
  const idx=await fetchRange(pak.id,indexOffset,count*16,pak.name+'/index');
  const matches=[];
  for(let i=0;i<count;i++){
    const o=i*16;
    const uid=u32(idx,o);
    for(const t of TARGETS){
      if(uid===t.hash){
        const offset=u32(idx,o+4), originalSize=u32(idx,o+8), sizeFlag=u32(idx,o+12);
        matches.push({label:t.label,path:t.path,hash:'0x'+uid.toString(16).padStart(8,'0'),index:i,offset,originalSize,storedSize:sizeFlag&0x00ffffff,method:'0x'+(sizeFlag&0xff000000).toString(16).padStart(8,'0')});
      }
    }
  }
  out.paks.push({name:pak.name,id:pak.id,count,indexOffset,dataOffset,indexCrc:'0x'+indexCrc.toString(16).padStart(8,'0'),matches});
}
writeFileSync('dist/kunlun-9x-pak-scan.json',JSON.stringify(out,null,2));
writeFileSync('dist/index.html','<!doctype html><meta charset="utf-8"><pre>'+JSON.stringify(out,null,2).replaceAll('&','&amp;').replaceAll('<','&lt;')+'</pre>');
try{
  const resp=await fetch('https://sharenotes.dev/api/v1/notes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({content:JSON.stringify(out),customSlug:'chanmenh-kunlun9x-pakscan-260927',expiresIn:'24h',title:'Kunlun 9x PAK scan'})});
  console.log('SHARENOTES',resp.status,await resp.text());
}catch(e){console.error('SHARENOTES_ERROR',String(e))}
console.log('KUNLUN9X_SCAN',JSON.stringify(out));

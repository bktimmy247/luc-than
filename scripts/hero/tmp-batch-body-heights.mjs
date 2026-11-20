// Post-batch QA: measure the non-transparent character silhouette inside every authored state cell.
// Reports median alpha-bounds height per clip and ratio vs idle. This counts weapon/pose height as well as body,
// so final judgement still needs a quick visual look, but it catches the earlier 1.34x idle-scale bug.
import sharp from 'sharp';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = process.argv[2] || 'assets/characters';
const slugs = process.argv.slice(3);
const dirs = slugs.length ? slugs.map(s => join(root, s)) : readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => join(root, d.name));
const med = a => { const b=[...a].sort((x,y)=>x-y);return b[Math.floor(b.length/2)]||0; };
const states = ['idle','run','basic','ultimate','hit','fall-die'];
for (const dir of dirs) {
  const f=join(dir,'runtime-meta.json'); if(!existsSync(f))continue;
  const meta=JSON.parse(readFileSync(f,'utf8'));
  const result={};
  for (const state of states) {
    const c=meta.clips?.[state]; if(!c?.pages?.length)continue;
    const p=c.pages[0], sheet=join(dir,p.file);
    const {data,info}=await sharp(sheet).ensureAlpha().raw().toBuffer({resolveWithObject:true});
    const heights=[];
    for(let n=0;n<c.frames;n++){
      const ox=(n%p.cols)*c.cellW, oy=Math.floor(n/p.cols)*c.cellH;
      let top=-1,bottom=-1;
      for(let y=0;y<c.cellH;y++){
        let any=false;
        for(let x=0;x<c.cellW&&!any;x++) any=data[((oy+y)*info.width+(ox+x))*4+3]>20;
        if(any){if(top<0)top=y;bottom=y;}
      }
      if(top>=0)heights.push(bottom-top+1);
    }
    result[state]={median:med(heights),cell:`${c.cellW}x${c.cellH}`,frames:c.frames};
  }
  const idle=result.idle?.median||1;
  for(const v of Object.values(result))v.ratio=+(v.median/idle).toFixed(3);
  console.log(`${dir.split(/[\\/]/).pop()}\t${JSON.stringify(result)}`);
}

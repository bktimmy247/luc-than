process.chdir('/home/claude/luc-than');const {default:sharp}=await import('/home/claude/luc-than/node_modules/sharp/lib/index.js');
import {readdirSync,readFileSync,writeFileSync,unlinkSync} from 'node:fs';import {createHash} from 'node:crypto';
if(process.argv[2]==='xem'){for(const s of readdirSync('assets/characters')){let h;try{h=JSON.parse(readFileSync(`assets/characters/${s}/hero.json`));}catch{continue;}const t=await sharp(h.art.portrait).trim({threshold:1}).toBuffer({resolveWithObject:true});if(t.info.height<395)console.log(s,t.info.width,t.info.height,-t.info.trimOffsetLeft,-t.info.trimOffsetTop);}process.exit();}
const D='assets/characters/cu-luc/',m=JSON.parse(readFileSync(D+'runtime-meta.json')).detail;
const c=await sharp(D+m.file).extract({left:0,top:0,width:m.cellW,height:m.cellH}).png().toBuffer(),t=await sharp(c).trim({threshold:1}).png().toBuffer({resolveWithObject:true});
const k=Math.min(527/t.info.width,403/t.info.height),w=Math.round(t.info.width*k),h=Math.round(t.info.height*k);const b=await sharp(t.data).resize(w,h,{kernel:'lanczos3',fit:'fill'}).png().toBuffer();
const L=Math.round((569-w)/2),T=process.argv[2]==='giua'?Math.round((446-h)/2):446-21-h;
const o=await sharp({create:{width:569,height:446,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:b,left:L,top:T}]).webp({lossless:true}).toBuffer();
const n=`portrait-${createHash('sha256').update(o).digest('hex').slice(0,8)}.webp`;for(const f of readdirSync(D))if(/^portrait-/.test(f))unlinkSync(D+f);writeFileSync(D+n,o);const H=JSON.parse(readFileSync(D+'hero.json'));H.art.portrait=D+n;writeFileSync(D+'hero.json',JSON.stringify(H,null,2)+'\n');console.log(n,w,h,L,T);

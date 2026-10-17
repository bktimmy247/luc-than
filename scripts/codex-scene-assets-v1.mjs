import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
export async function buildCodexScenes(root){
 const {default:sharp}=await import('sharp');
 const backgrounds={kim:'lac-yen-showcase-bg.jpg',soul:'bach-dien-showcase-bg.jpg',thuy:'thuy-nuong-roi-nuoc-showcase-bg.jpg',hoa:'co-dao-ganh-hoi-showcase-bg.jpg',moc:'to-diep-showcase-bg.jpg',mong:'luc-anh-showcase-bg.png'};
 const out=join(root,'dist/assets/ui/codex-scenes');mkdirSync(out,{recursive:true});
 for(const [key,file] of Object.entries(backgrounds)){
  await sharp(join(root,'assets/ui/hero-detail',file)).resize(800,1000,{fit:'cover'}).webp({quality:84}).toFile(join(out,key+'.webp'));
 }
}

export async function finalizeCodexPosters(root){
 const {default:sharp}=await import('sharp');
 const file=join(root,'dist/index.html'),html=readFileSync(file,'utf8');
 const match=html.match(/const preparationIdlePacks = (\{[^\n]+\});/);
 if(!match)throw Error('Codex: canonical preparation posters missing');
 const packs=JSON.parse(match[1]);
 const posters={};
 for(const [id,pack] of Object.entries(packs)){
  if(!pack.poster?.src)continue;
  const dest=`assets/ui/codex-scenes/hero-${id}.webp`;
  // Single static gallery image: trim transparent margins only. Never key a color,
  // modify an animation frame registration, or rewrite the canonical poster.
  await sharp(join(root,'dist',pack.poster.src)).trim({background:{r:0,g:0,b:0,alpha:0},threshold:1}).webp({lossless:true}).toFile(join(root,'dist',dest));
  posters[id]=dest;
 }
 const marker='const codexPosters = {}; // CODEX_POSTERS_BUILD';
 if(html.split(marker).length!==2)throw Error('Codex poster marker missing/ambiguous');
 writeFileSync(file,html.replace(marker,()=>`const codexPosters = ${JSON.stringify(posters)}; // CODEX_POSTERS_BUILD`));
}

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

export function finalizeCodexPosters(root){
 const file=join(root,'dist/index.html'),html=readFileSync(file,'utf8');
 const match=html.match(/const preparationIdlePacks = (\{[^\n]+\});/);
 if(!match)throw Error('Codex: canonical preparation posters missing');
 const packs=JSON.parse(match[1]);
 const posters=Object.fromEntries(Object.entries(packs).filter(([,pack])=>pack.poster?.src).map(([id,pack])=>[id,pack.poster.src]));
 const marker='const codexPosters = {}; // CODEX_POSTERS_BUILD';
 if(html.split(marker).length!==2)throw Error('Codex poster marker missing/ambiguous');
 writeFileSync(file,html.replace(marker,()=>`const codexPosters = ${JSON.stringify(posters)}; // CODEX_POSTERS_BUILD`));
}

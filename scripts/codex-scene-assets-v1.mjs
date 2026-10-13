import {mkdirSync} from 'node:fs';
import {join} from 'node:path';
export async function buildCodexScenes(root){
 const {default:sharp}=await import('sharp');
 const backgrounds={kim:'11-lang-lo-dong',soul:'06-ben-song-den-hoa',thuy:'03-ho-lien-nguyet',hoa:'20-san-hoi-mua-vang',moc:'08-co-moc-dinh-lang',mong:'15-tim-hoang-hon'};
 const out=join(root,'dist/assets/ui/codex-scenes');mkdirSync(out,{recursive:true});
 for(const [key,file] of Object.entries(backgrounds)){
  await sharp(join(root,'assets/battle/backgrounds-v1',file+'.png')).resize(800,1000,{fit:'cover'}).webp({quality:84}).toFile(join(out,key+'.webp'));
 }
}

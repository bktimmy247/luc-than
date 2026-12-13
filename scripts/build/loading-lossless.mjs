import {readFileSync,writeFileSync,mkdirSync,readdirSync,existsSync} from 'node:fs';
import {join,dirname} from 'node:path';
import sharp from 'sharp';

export const LOADING_BACKGROUNDS=Object.freeze([
 'assets/hub/background-v3240/vietnamese-cloud-citadel.png',
 'assets/hub/foreground-v3240/vietnamese-gateway-foreground.png',
 'assets/battle/backgrounds-v1/06-ben-song-den-hoa.png'
]);
const iconDir='assets/ui/menu-v3233/icons';
const outputPath=src=>src.startsWith(iconDir+'/')?src.replace(iconDir+'/',iconDir+'/lossless-v1/').replace(/\.png$/,'.webp'):src.replace(/\.png$/,'.lossless-v1.webp');
export function patchLoadingImages(html,backgrounds=LOADING_BACKGROUNDS){
 // Covers literal URLs and the existing ${icon}/${cleanMenuIcons[name]} templates.
 // friends.png is a truncated legacy file. The shipped hub already overrides
 // it with friends-v2.png; select that same canonical icon before first paint.
 let out=html.replaceAll("friends:'friends'","friends:'friends-v2'").replaceAll(iconDir+'/friends.png',iconDir+'/friends-v2.png');
 out=out.replace(/assets\/ui\/menu-v3233\/icons\/([^\s"'`<>/]+)\.png/g,(_all,name)=>iconDir+'/lossless-v1/'+name+'.webp');
 for(const src of backgrounds)out=out.replaceAll(src,outputPath(src));
 return out;
}
// P0: the URL map is pre-applied to source index.html + battle.html at the same
// bytes this used to write, so the build only encodes assets. Guard that the
// source map never regresses: 0 icon .png refs and 0 background .png refs.
export function assertLoadingMap(html,label){
 const png=[...html.matchAll(/assets\/ui\/menu-v3233\/icons\/([^\s"'`<>/]+)\.png/g)].map(m=>m[1]);
 if(png.length)throw new Error(label+': '+png.length+' icon .png refs remain ('+png.join(',')+')');
 const missing=LOADING_BACKGROUNDS.filter(src=>html.includes(src));
 if(missing.length)throw new Error(label+': background .png refs remain ('+missing.join(',')+')');
}
export async function buildLoadingLossless(root,{backgrounds=LOADING_BACKGROUNDS}={}){
 const dist=join(root,'dist'),icons=join(dist,iconDir);
 const sources=[...readdirSync(icons).filter(n=>n.endsWith('.png')&&n!=='friends.png').sort().map(n=>iconDir+'/'+n),...backgrounds];
 const images=[];
 // Sequential conversion bounds build memory; no new runtime loader/cache.
 for(const src of sources){
  const original=readFileSync(join(dist,src));
  const {data,info}=await sharp(original).ensureAlpha().raw().toBuffer({resolveWithObject:true}).catch(error=>{throw new Error('Loading image '+src+': '+error.message)});
  const encoded=await sharp(data,{raw:{width:info.width,height:info.height,channels:4}}).webp({lossless:true,effort:4}).toBuffer();
  const decoded=await sharp(encoded).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if(decoded.info.width!==info.width||decoded.info.height!==info.height)throw new Error('Lossless dimensions: '+src);
  for(let i=0;i<data.length;i+=4){
   if(data[i+3]!==decoded.data[i+3]||(data[i+3]&&(data[i]!==decoded.data[i]||data[i+1]!==decoded.data[i+1]||data[i+2]!==decoded.data[i+2])))throw new Error('Lossless visible pixel mismatch: '+src);
  }
  const dest=outputPath(src);mkdirSync(dirname(join(dist,dest)),{recursive:true});writeFileSync(join(dist,dest),encoded);
  images.push({src,dest,width:info.width,height:info.height,before:original.length,after:encoded.length,visiblePixelsEqual:true});
 }
 const problems=[];
 for(const name of ['index.html','battle.html']){
  const file=join(dist,name);if(!existsSync(file))continue;
  // P0: the whole static map now lives in the owning source files, so the build
  // no longer edits HTML. Fail closed if any generator reintroduces a .png URL.
  try{assertLoadingMap(readFileSync(file,'utf8'),'dist/'+name)}catch(error){problems.push(error.message);}
 }
 if(problems.length)throw new Error(problems.join(' | '));
 const report={images,before:images.reduce((n,x)=>n+x.before,0),after:images.reduce((n,x)=>n+x.after,0)};
 writeFileSync(join(dist,'loading-lossless-report.json'),JSON.stringify(report,null,2));
 console.log('LOADING_LOSSLESS:'+JSON.stringify(report));return report;
}

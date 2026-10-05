import sharp from 'sharp';
import {mkdirSync,writeFileSync} from 'node:fs';
const root='assets/ui/menu-v3233/icons/';
const icons=['arena','bag','chat','daily','expedition','festival','forge','friends-v2','guild','heroes','hub','hunt','jobs','mail','profile-ong-pho-imagen','quests','resource-energy-imagen','resource-gem-imagen','resource-gold-imagen','shop','story','summon','team'];
const inputs=[['city','assets/hub/background-v3240/vietnamese-cloud-citadel.png',960],['foreground','assets/hub/foreground-v3240/vietnamese-gateway-foreground.png',720],...icons.map(x=>[x,root+x+'.png',192])];
mkdirSync('review-dist/art',{recursive:true});
for(const [name,path,width] of inputs){
 const buffer=await sharp(path).resize({width,withoutEnlargement:true}).webp({quality:86}).toBuffer();
 writeFileSync('review-dist/art/'+name+'.webp',buffer);
 console.log('REVIEW_ASSET:'+name+':'+buffer.toString('base64'));
}

import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
export const REVIEW_ASSETS=['assets/ui/son-ha-review/temple.webp','assets/characters/linh-dong/card.webp','assets/characters/bach-dien/card.webp','assets/characters/luc-anh/card.webp','assets/characters/ong-pho/card.png','assets/ui/account-relics/trong-dong.png','assets/ui/account-relics/ngoc-bich.png','assets/ui/account-relics/no-than.png','assets/ui/account-antiques/sach-thien-nam.png'];
export function installSonHaReview(root,out=join(root,'dist')){
 mkdirSync(join(out,'son-ha-review'),{recursive:true});
 copyFileSync(join(root,'src/ui/son-ha-review/index.html'),join(out,'son-ha-review.html'));
 for(const file of ['model.mjs','app.mjs','styles.css'])copyFileSync(join(root,'src/ui/son-ha-review',file),join(out,'son-ha-review',file));
 for(const path of REVIEW_ASSETS){mkdirSync(dirname(join(out,path)),{recursive:true});copyFileSync(join(root,path),join(out,path));}
}
export function standaloneSonHaReview(root){
 let html=readFileSync(join(root,'src/ui/son-ha-review/index.html'),'utf8');
 let css=readFileSync(join(root,'src/ui/son-ha-review/styles.css'),'utf8');
 let js=readFileSync(join(root,'src/ui/son-ha-review/model.mjs'),'utf8').replace(/\bexport /g,'')+'\n'+readFileSync(join(root,'src/ui/son-ha-review/app.mjs'),'utf8').replace(/^import[^\n]+\n/,'');
 for(const path of REVIEW_ASSETS){const mime=path.endsWith('.png')?'image/png':'image/webp',data='data:'+mime+';base64,'+readFileSync(join(root,path)).toString('base64');css=css.split('../'+path).join(data);js=js.split(path).join(data);}
 html=html.replace('<link rel="stylesheet" href="son-ha-review/styles.css">',`<style>${css}</style>`).replace('<script type="module" src="son-ha-review/app.mjs"></script>',`<script type="module">${js.replace(/<\/script/gi,'<\\/script')}</script>`);
 return html;
}
if(process.argv[1]&&resolve(process.argv[1])===resolve(import.meta.filename)){
 const root=process.cwd(),out=resolve(process.argv[2]||'dist-review');installSonHaReview(root,out);writeFileSync(join(out,'index.html'),readFileSync(join(out,'son-ha-review.html')));writeFileSync(join(out,'son-ha-offline.html'),standaloneSonHaReview(root));console.log('Son Ha review built at '+out);
}

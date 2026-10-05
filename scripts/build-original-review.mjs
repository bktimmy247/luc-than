import {mkdirSync,copyFileSync,cpSync} from 'node:fs';
mkdirSync('dist/original-review',{recursive:true});
for(const f of ['app.mjs','model.mjs','styles.css'])copyFileSync('src/original-review/'+f,'dist/original-review/'+f);
copyFileSync('src/original-review/index.html','dist/index.html');
cpSync('review-dist/art','dist/art',{recursive:true});
for(const [name,file] of [['linh-dong','card.webp'],['bach-dien','card.webp'],['luc-anh','card.webp'],['ong-pho','card.png']]){mkdirSync('dist/assets/characters/'+name,{recursive:true});copyFileSync('assets/characters/'+name+'/'+file,'dist/assets/characters/'+name+'/'+file);}

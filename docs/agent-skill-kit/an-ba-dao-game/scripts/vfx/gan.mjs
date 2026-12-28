// gan.mjs: gắn một cảnh vẽ (painter) vào ulti của một tướng trong bản nháp ở máy mình. Chạy lại bao nhiêu lần cũng được.
//   node gan.mjs <repo> <slug> <painter.js> <bang-mau.json> [chieu.json]
// Đổi ba chỗ: src/runtime/ult-painters.js, src/runtime/vfx-timing.json, hero.json (acting, bỏ area và lớp phụ của cinematic).
// KHÔNG đổi release, hits, sát thương, trừ khi chieu.json ghi rõ. Mọi khóa trong chieu.json đè lên mặc định bên dưới.
import {existsSync,readFileSync as r,writeFileSync as w} from 'node:fs';
const [R,slug,fp,fm,fc]=process.argv.slice(2);if(!fm){console.log('node gan.mjs <repo> <slug> <painter.js> <bang-mau.json> [chieu.json]');process.exit(1);}
// Kiểm tên trước khi ghi bất cứ file nào: slug là tên thư mục (gạch ngang), không phải mã tướng (gạch dưới).
if(!existsSync(`${R}/assets/characters/${slug}/hero.json`)){console.log(`không có tướng "${slug}". Dùng tên thư mục trong assets/characters, ví dụ "${slug.replaceAll('_','-')}". Chưa ghi file nào.`);process.exit(1);}
const J=f=>JSON.parse(r(f,'utf8')),ten=slug.replace(/-(\w)/g,(_,c)=>c.toUpperCase()),mau=J(fm),them=fc?J(fc):{};
// 1. painter
{const f=R+'/src/runtime/ult-painters.js',A=` // <<< ${slug}\n`,B=` // >>> ${slug}\n`;let s=r(f,'utf8').replaceAll('\r\n','\n');
 const i=s.indexOf(A);if(i>=0)s=s.slice(0,i)+s.slice(s.indexOf(B)+B.length);s=s.replaceAll(`,'${slug}':${ten}`,'');
 const m=[...s.matchAll(/^ return \{'trung-co':.*\};$/gm)].pop();if(!m)throw Error('không thấy bảng painter ở cuối ult-painters.js');
 const code=r(fp,'utf8').replaceAll('\r\n','\n').replace('const MAU=',`const ${ten}=`);if(!code.includes(`const ${ten}=`))throw Error('painter phải mở đầu bằng const MAU=');
 s=s.slice(0,m.index)+A+code.trimEnd()+'\n'+B+m[0].replace('};',`,'${slug}':${ten}};`)+s.slice(m.index+m[0].length);w(f,s);}
// 2. đồng hồ hiệu ứng giữ nguyên theo ms
{const f=R+'/src/runtime/vfx-timing.json';let s=r(f,'utf8');const re=new RegExp(`("${slug}": ?\\{)([^}]*)(\\})`),m=s.match(re);
 if(!m)s=s.replace(/"heroes": ?\{/,`$&\n    "${slug}": { "ultimate": "original" },`);
 else s=s.replace(re,(_,a,b,c)=>a+(/"ultimate"/.test(b)?b.replace(/"ultimate": ?("[^"]*"|\d+)/,'"ultimate": "original"'):b.trimEnd()+', "ultimate": "original" ')+c);w(f,s);JSON.parse(s);}
// 3. dữ liệu chiêu
{const f=`${R}/assets/characters/${slug}/hero.json`,h=J(f),u=h.battle.actions.ultimate,c=J(`${R}/assets/characters/${slug}/runtime-meta.json`).clips.ultimate;let t=0;
 const frames=c.frameDurationsMs.map((ms,i)=>{const o=[Math.round(t),i];t+=ms;return o;}),{acting={},...ngoai}=them;
 delete u.area;h.battle.tempo={...h.battle.tempo,ultimate:1};
 u.cinematic={source:'bản nháp tập nâng ulti, giữ ý của ulti cũ; không chớp trắng',impact:{hit:0,flash:0,shake:0,shakeMs:420},feel:{hit:0,victim:{flash:0,flashMs:180,knock:0,lift:0,delay:0,knockMs:1,recoverMs:1}}};
 Object.assign(u,ngoai);const H=u.hits[u.hits.length-1];
 u.acting={scene:true,fine:true,painter:slug,keys:[{at:0},{at:u.recovery}],frames,front:{from:960,to:H+1690,hud:[H-80,H+1350],clear:{from:160,to:H+900,ms:280,rx:9,ry:9}},shakes:[{at:H-5,ms:420,amp:9}],grades:[{color:'#03101a',alpha:.86,from:60,full:620,to:H+700,out:800}],...mau,...acting};
 w(f,JSON.stringify(h,null,2)+'\n');console.log('đã gắn',slug,'| hits',u.hits.join(','),'| painter',Object.keys(u.acting).join(','));}

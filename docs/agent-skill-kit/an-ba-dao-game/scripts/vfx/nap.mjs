// nap.mjs: đưa thay đổi của MỘT tướng từ battle.html vào dist đã dựng, khỏi dựng lại cả game (chỉ để thử ở máy mình).
//   node nap.mjs <repo> <slug>      chạy SAU  node scripts/hero/resync-authored-runtime.mjs
// Nạp: khối dữ liệu tướng, bảng cảnh vẽ ult-painters, đồng hồ hiệu ứng, trang ảnh. Đổi file khác thì npm run build lại.
import {readFileSync as r,writeFileSync as w,cpSync,existsSync,readdirSync,rmSync} from 'node:fs';
const [R,slug]=process.argv.slice(2),src=r(R+'/battle.html','utf8').replaceAll('\r\n','\n');let out=r(R+'/dist/battle.html','utf8').replaceAll('\r\n','\n');
const id=JSON.parse(r(`${R}/assets/characters/${slug}/hero.json`,'utf8')).id;
function hero(s){const i=s.search(new RegExp(`"hero_splus_[a-z0-9_]+":\\{"id":"${id}"`));if(i<0)throw Error('không thấy khối '+id);let d=0,q=false;
 for(let k=s.indexOf('{',i);k<s.length;k++){const c=s[k];if(q){if(c==='\\')k++;else if(c==='"')q=false;}else if(c==='"')q=true;else if(c==='{')d++;else if(c==='}'&&!--d)return [i,k+1];}}
function ve(s){const i=s.indexOf('var ULT_PAINTERS='),k=s.indexOf("return {'trung-co':",i),e=s.indexOf('})();',k)+5;if(i<0||k<0||e<5)throw Error('không thấy bảng cảnh vẽ');return [i,e];}
function gio(s){const m=s.match(new RegExp(`"${slug}": ?\\{ ?"(?:basic|ultimate|lead)": ?(?:"original"|\\d+)[^}]*\\}`));return m?[m.index,m.index+m[0].length]:null;}
for(const [ten,f] of [['tướng',hero],['cảnh vẽ',ve],['đồng hồ',gio]]){const a=f(src),b=f(out);if(!a||!b){console.log('bỏ qua',ten);continue;}out=out.slice(0,b[0])+src.slice(...a)+out.slice(b[1]);}
w(R+'/dist/battle.html',out);
const V=`${R}/dist/assets/vfx/${slug}`;if(existsSync(V))for(const f of readdirSync(V))if(f.startsWith('vfx-ult-')&&!existsSync(`${R}/assets/vfx/${slug}/${f}`))rmSync(V+'/'+f);
for(const d of [`assets/vfx/${slug}`,`assets/characters/${slug}`])if(existsSync(`${R}/${d}`))cpSync(`${R}/${d}`,`${R}/dist/${d}`,{recursive:true});
console.log('đã nạp',slug);

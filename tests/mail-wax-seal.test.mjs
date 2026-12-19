import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const read = path => readFileSync(new URL('../'+path,import.meta.url),'utf8').trim();
const js = read('src/ui/mail-hall-runtime.js');
const css = read('src/ui/mail-hall.css');

test('wax-seal game build uses the same owner runtime and responsive layout', () => {
  assert.equal(read('src/ui/folded/mail-hall-v1-body.html'),'<script id="hv-mail-hall-js">'+js+'\n</script>');
  assert.equal(read('src/ui/folded/mail-hall-v1-head.html'),'<style id="hv-mail-hall-css">'+css+'\n</style>');
  assert.match(css,/mx-db[^}]*white-space:pre-wrap/);
  assert.match(css,/44px/);
  assert.doesNotMatch(css,/-webkit-line-clamp/);
});

test('uses real application commands, shows every reward and exact amounts', () => {
  assert.match(js,/its\.map\(/);
  assert.match(js,/Number\(it\.n\)\.toLocaleString\('vi-VN'\)/);
  assert.match(js,/claimMail\(\+t\.dataset\.claim\)/);
  assert.match(js,/claimAllMail\(\)/);
  assert.match(js,/openGifts\.length > 1/);
  assert.match(js,/Nhận quà/);
  assert.doesNotMatch(js,/\.slice\(0, 3\)|Math\.round\(n \/ 1000/);
});

test('only the reserved legacy welcome letter gets the Bé An copy', () => {
  const owner = js.slice(js.indexOf('  function mailStoryCopy'),js.indexOf('  function draw'));
  const copy = runInNewContext(owner + '\nmailStoryCopy');
  const legacy = Object.freeze({ id:1,t:0,from:'Giang Hồ',title:'Chào mừng Kẻ Mất Ngủ mới',
    body:'Thành phố ngủ mãi cần một người còn thức. Quà nhập môn gửi kèm — nhận rồi đi cứu giấc ngủ nào.',
    reward:Object.freeze({gold:300,gems:30}),claimed:true });
  assert.equal(copy(legacy).title,'Quà nhập môn Giang Hồ');
  assert.match(copy(legacy).body,/Bé An.*tìm Ba.*Trấn Đình Làng/);
  assert.match(legacy.title,/Kẻ Mất Ngủ/);
  assert.equal(legacy.claimed,true);
  assert.deepEqual(legacy.reward,{gold:300,gems:30});
  const other = {...legacy,id:9};
  assert.equal(copy(other),other);
  assert.match(css,/\.hv-mail-back\{[^}]*ghd\/back\.webp/);
});

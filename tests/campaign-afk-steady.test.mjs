// Owner 02/01/2027: "màn afk hình đang bị chưa load đủ thì phải cứ chớp nháy khó chịu".
// Chạy chính bộ vẽ màn treo máy của bản build với mạng giả, theo dõi từng khung hình từng tướng.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { simulateAfk } from './fixtures/afk-scene-sim.mjs';

const html = readFileSync('dist/index.html', 'utf8');
const sizeOf = file => existsSync('dist/' + file) ? statSync('dist/' + file).size : 60_000;
const squad = ids => ids.map((id, slot) => ({ id, slot, row: slot < 3 ? 'front' : 'back' }));
const SQUADS = {
  'tướng mới': squad(['hero_splus_diem_nuong', 'hero_splus_quy_giap', 'hero_splus_ong_dia', 'hero_splus_bu_nhin', 'hero_splus_lao_cu', 'hero_splus_mi_ma']),
  'đội đời đầu': squad(['hero_splus_linh_dong', 'hero_splus_bach_dien', 'ong_hang_pho', 'luc_anh', 'dinh_loi', 'thay_mo']),
  'đội trộn': squad(['co_nuong', 'hero_splus_ky_van', 'hero_splus_tieu_phong', 'hero_splus_hong_thuong', 'hero_splus_nyx', 'hero_splus_tich_dao'])
};
const NETS = { '9 Mbps': { bytesPerMs: 1125, rtt: 170 }, '2 Mbps': { bytesPerMs: 250, rtt: 400 }, 'mạng nhanh': { bytesPerMs: 20_000, rtt: 20 } };

for (const [name, picks] of Object.entries(SQUADS)) for (const [net, speed] of Object.entries(NETS)) {
  test(`treo máy không chớp: ${name}, ${net}`, async () => {
    const run = await simulateAfk({ html, squad: picks, sizeOf, seconds: net === '2 Mbps' ? 120 : 60, ...speed });
    for (const [id, hero] of Object.entries(run.heroes)) {
      assert.ok(hero.first != null, id + ' phải hiện hình');
      assert.deepEqual({ id, mất: hero.gone, chânDung: hero.bust, giật: hero.flip }, { id, mất: 0, chânDung: 0, giật: 0 });
    }
    assert.ok(run.farmTime > 10_000, 'cảnh vẫn diễn tiếp: ' + run.farmTime);
    assert.ok(run.peak <= 128 * 1024 * 1024);
  });
}
test('một tấm hỏng thì tướng đó vẫn đứng yên trên sân và cảnh không dừng', async () => {
  const run = await simulateAfk({ html, squad: SQUADS['tướng mới'], sizeOf, bytesPerMs: 20_000, rtt: 20, seconds: 60, fail: src => /quy-giap\/(?:run|basic)/.test(src) });
  assert.equal(run.heroes.quy_giap.gone + run.heroes.quy_giap.bust + run.heroes.quy_giap.flip, 0);
  assert.ok(run.farmTime > 24_000, 'qua hết một vòng: ' + run.farmTime);
});
test('mọi tấm của một tướng đều hỏng thì mới dùng chân dung, và giữ yên', async () => {
  const run = await simulateAfk({ html, squad: SQUADS['tướng mới'], sizeOf, bytesPerMs: 20_000, rtt: 20, seconds: 60, fail: src => /quy[-_]giap/.test(src) && !src.startsWith('portrait/') });
  assert.ok(run.heroes.quy_giap.bust >= 1);
  assert.ok(run.farmTime > 10_000);
});
test('ảnh khung đầu đã có từ lần tải đầu: cả đội có mặt ngay, không chờ tấm hoạt hình', async () => {
  const run = await simulateAfk({ html, squad: SQUADS['tướng mới'], sizeOf, bytesPerMs: 1125, rtt: 170, seconds: 20, stocked: file => /detail-poster/.test(file) });
  for (const [id, hero] of Object.entries(run.heroes)) assert.ok(hero.first < 400, id + ' hiện sau ' + hero.first + ' ms');
});

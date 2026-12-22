// 21/12/2026 — anh Cường: Hành Tẩu "chưa đánh hết trận đã được thông báo chiến thắng"; hồ ly (Tịch Dao) ở Trận Hình bé hơn tướng khác.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const idle = readFileSync(new URL('../src/ui/team-idle.js', import.meta.url), 'utf8');
const folded = readFileSync(new URL('../src/ui/folded/team-3d-v1-body.html', import.meta.url), 'utf8');

test('Hành Tẩu: mọi tầng chỉ thắng khi hạ hết địch (không còn luật ẩn hạ thủ lĩnh / cầm cự / bảo hộ / nghi thức)', () => {
  assert.match(index, /if\(battleId==='__rogue'\)return \{type:'eliminate'\};/);
  assert.doesNotMatch(index, /cycle=\['eliminate','priority','survive','protect','ritual'\]/);
});

test('Trận Hình: renderer idle riêng bị thiếu chiều cao được phóng tới thân chuẩn, không thu nhỏ tướng nào', () => {
  assert.match(idle, /LEGACY_FRAMED = \{[^}]*tich_dao: 1[^}]*\}/);
  assert.match(idle, /LEGACY_FRAMED = \{[^}]*hong_thuong: 1[^}]*\}/);
  assert.match(idle, /Math\.max\(1, Math\.min\(1\.8, BODY_FILL \/ \(foot\.y - top\)\)\)/);
  assert.match(idle, /\* fill, W = H \* w0 \/ h0/);
  assert.ok(folded.includes(idle), 'bản gập giống team-idle.js');
});

/* Hồn Việt — build step: chèn Thành Chính Tour v1 vào dist/index.html.
 *
 * index.html là file 1,9MB do nhiều owner patch cùng ghi. Thêm một <script> duy nhất
 * trước </body> (chạy CUỐI pipeline) là cách ít xung đột nhất; tour tự dựng DOM,
 * không cần sửa markup nào khác.
 *
 * Idempotent: nếu đã có <script id="hv-hub-tour"> thì trả nguyên bản.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const MODULE_PATH = 'src/runtime/hub-tour-v1.js';
const SCRIPT_ID = 'hv-hub-tour';
const INSTALLED = `id="${SCRIPT_ID}"`;

export function patchHubTour(html, root = process.cwd()) {
  if (html.includes(INSTALLED)) return html;

  const source = readFileSync(join(root, MODULE_PATH), 'utf8');
  if (/^\s*(?:import|export)\s/m.test(source)) {
    throw new Error('hub-tour: module phải là IIFE thuần, không import/export');
  }
  if (source.includes('</script')) {
    throw new Error('hub-tour: module không được chứa chuỗi đóng thẻ script');
  }

  const close = html.lastIndexOf('</body>');
  if (close < 0) throw new Error('hub-tour: index.html thiếu </body>');
  const block = `<script id="${SCRIPT_ID}">\n${source}\n</script>\n`;
  return html.slice(0, close) + block + html.slice(close);
}

export default patchHubTour;

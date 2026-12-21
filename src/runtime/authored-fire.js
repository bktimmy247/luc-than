// Chu Tuoc fire core — mechanical port of the approved demo render_battle_v3.py fire pipeline
// (tongues / ground_fire / smoke_col / EMB_GOLD / radial / noise2 / soft-knee grade).
// Classic-script globals (folded into battle.html). Depends on NumpyRng (numpy-rng.js).
// All constants are the demo's; pixel sizes scale by k = bodyHeight/330 (k=1 at demo scale).

// ---- PIL-compatible bicubic resize (L/uint8), separable, a=-0.5, support 2 ----
function authoredBicubicKernel(x) {
  x = Math.abs(x);
  if (x <= 1) return ((1.5 * x - 2.5) * x) * x + 1;
  if (x < 2) return (((-0.5 * x + 2.5) * x - 4) * x + 2);
  return 0;
}
function authoredResampleAxis(src, srcN, dstN, get, set) {
  // generic 1D resample helper used via closures below
}
var authoredBicubicCoeffCache = new Map();
function authoredBicubicResize(src, sw, sh, dw, dh) {
  // src: Uint8Array sw*sh (row-major). returns Uint8Array dw*dh. Horizontal then vertical.
  const support = 2.0;
  // 18/12 perf: the weights depend only on (dstN, srcN), so they are built once and reused (same numbers).
  function coeffs(dstN, srcN) {
    const ck = dstN + ':' + srcN, hit = authoredBicubicCoeffCache.get(ck);
    if (hit) return hit;
    const out = buildCoeffs(dstN, srcN);
    if (authoredBicubicCoeffCache.size > 32) authoredBicubicCoeffCache.delete(authoredBicubicCoeffCache.keys().next().value);
    authoredBicubicCoeffCache.set(ck, out);
    return out;
  }
  function buildCoeffs(dstN, srcN) {
    const scaleInv = srcN / dstN;
    const fscale = scaleInv > 1 ? scaleInv : 1.0;
    const sup = support * fscale;
    const out = [];
    for (let i = 0; i < dstN; i++) {
      const center = (i + 0.5) * scaleInv - 0.5;
      let xmin = Math.floor(center - sup + 0.5), xmax = Math.floor(center + sup + 0.5);
      if (xmin < 0) xmin = 0; if (xmax > srcN - 1) xmax = srcN - 1;
      const w = []; let sum = 0;
      for (let x = xmin; x <= xmax; x++) { const v = authoredBicubicKernel((x - center) / fscale); w.push(v); sum += v; }
      for (let k = 0; k < w.length; k++) w[k] /= sum;
      out.push({ xmin, w });
    }
    return out;
  }
  // horizontal: sw -> dw, for each row
  const hc = coeffs(dw, sw);
  const mid = new Float32Array(dw * sh);
  for (let y = 0; y < sh; y++) {
    const row = y * sw;
    for (let x = 0; x < dw; x++) {
      const { xmin, w } = hc[x]; let s = 0;
      for (let k = 0; k < w.length; k++) s += w[k] * src[row + xmin + k];
      mid[y * dw + x] = s;
    }
  }
  // vertical: sh -> dh
  const vc = coeffs(dh, sh);
  const out = new Uint8Array(dw * dh);
  for (let y = 0; y < dh; y++) {
    const { xmin, w } = vc[y];
    for (let x = 0; x < dw; x++) {
      let s = 0;
      for (let k = 0; k < w.length; k++) s += w[k] * mid[(xmin + k) * dw + x];
      let v = Math.round(s); if (v < 0) v = 0; if (v > 255) v = 255;
      out[y * dw + x] = v;
    }
  }
  return out;
}
// ---- smoothstep / radial / ground_fire / smoke_col / tongues / embers / grade (demo v3) ----
function authoredSS(e0, e1, x) { let t = (x - e0) / (e1 - e0); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
function authoredSm(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
// separable gaussian blur of a single-channel Float32Array (sigma = radius), clamp edges
function authoredGaussBlur(src, W, H, radius) {
  const sigma = radius, r = Math.max(1, Math.ceil(sigma * 3)), k = new Float32Array(2 * r + 1);
  let ks = 0; for (let i = -r; i <= r; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); k[i + r] = v; ks += v; }
  for (let i = 0; i < k.length; i++) k[i] /= ks;
  const tmp = new Float32Array(W * H), out = new Float32Array(W * H);
  // 18/12 perf: the heat/cream maps are 0 except around the tongues. Only the box that can reach a non-zero
  // sample (non-zero box grown by the kernel radius) is summed; everything outside is exactly 0 either way.
  // Inside the box the loops, clamping and summation order are unchanged, so the result is bit-identical.
  let x0 = W, x1 = -1, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) { const row = y * W; for (let x = 0; x < W; x++) if (src[row + x] !== 0) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
  if (x1 < 0) return out;
  const bx0 = Math.max(0, x0 - r), bx1 = Math.min(W - 1, x1 + r), by0 = Math.max(0, y0 - r), by1 = Math.min(H - 1, y1 + r);
  for (let y = y0; y <= y1; y++) for (let x = bx0; x <= bx1; x++) {
    let s = 0; for (let i = -r; i <= r; i++) { let xx = x + i; if (xx < 0) xx = 0; if (xx >= W) xx = W - 1; s += k[i + r] * src[y * W + xx]; }
    tmp[y * W + x] = s;
  }
  for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
    let s = 0; for (let i = -r; i <= r; i++) { let yy = y + i; if (yy < 0) yy = 0; if (yy >= H) yy = H - 1; s += k[i + r] * tmp[yy * W + x]; }
    out[y * W + x] = s;
  }
  return out;
}
function authoredRadial(W, H, cx, cy, rx, ry, col, power) {
  const out = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry; let g = 1 - Math.sqrt(dx * dx + dy * dy); g = g < 0 ? 0 : g > 1 ? 1 : g; g = Math.pow(g, power);
    const o = (y * W + x) * 3; out[o] = g * col[0]; out[o + 1] = g * col[1]; out[o + 2] = g * col[2];
  }
  return out;
}
// ground_fire: per-pixel noise-driven flame field. flick = noise2(int(t*15)+100, 60, 34) at full frame.
// 18/12 perf: the u-only factor exp(-u*u*2.2) is computed once per column and the v-only factors once per row
// (same expressions, same multiplication order, so the result is bit-identical). Rows where the smoothstep is 0
// are exactly 0 and are written as 0 without the per-pixel work. `out` (optional) is a reusable buffer.
function authoredGroundFire(W, H, cx, cy, w, t, amt, out) {
  const flick = authoredNoise2(Math.floor(t * 15) + 100, 60, 34, W, H);
  if (!out || out.length !== W * H * 3) out = new Float32Array(W * H * 3);
  const ex = new Float64Array(W);
  for (let x = 0; x < W; x++) { const u = (x - cx) / w; ex[x] = Math.exp(-u * u * 2.2); }
  for (let y = 0; y < H; y++) {
    const v = (cy - y) / (w * 0.55), vc = v < 0 ? 0 : v, ss = authoredSS(-0.12, 0.05, v), row = y * W;
    if (ss === 0) { out.fill(0, row * 3, (row + W) * 3); continue; }
    for (let x = 0; x < W; x++) {
      const fl = flick[row + x];
      let f = ex[x] * Math.exp(-vc * (2.2 + 1.5 * (1 - fl))) * ss * (0.5 + 0.7 * fl);
      f *= amt;
      const o = (row + x) * 3; out[o] = f; out[o + 1] = f * 0.55 * (0.6 + 0.4 * f); out[o + 2] = f * 0.12;
    }
  }
  return out;
}
// smoke_col alpha map (normal blend), uses static N1/N2 fields
// 18/12 perf: row terms (sin wobble, falloff, both smoothsteps) hoisted out of the pixel loop, same expressions and
// order (bit-identical). Rows outside the column (either smoothstep factor 0) are exactly 0. `out` is optional reuse.
function authoredSmokeCol(W, H, cx, base, h, w, t, amt, N1, N2, out) {
  if (!out || out.length !== W * H) out = new Float32Array(W * H);
  const uc = new Float64Array(W);
  for (let x = 0; x < W; x++) uc[x] = (x - cx) / w;
  for (let y = 0; y < H; y++) {
    const v = (base - y) / h, row = y * W;
    const s1 = authoredSS(0, 0.15, v), s2 = (1 - authoredSS(0.7, 1.1, v));
    if (s1 === 0 || s2 === 0) { out.fill(0, row, row + W); continue; }
    const w0 = 0.25 * Math.sin(v * 7 - t * 5), vc = v < 0 ? 0 : v, den = (0.25 + 0.6 * vc);
    for (let x = 0; x < W; x++) {
      const q = row + x, u = uc[x];
      const wob = w0 + 0.15 * (N2[q] - 0.5) * 2;
      const body = Math.exp(-((u - wob * v) ** 2) / den) * s1 * s2;
      let a = body * (0.55 + 0.45 * N1[q]) * amt; a = a < 0 ? 0 : a > 0.85 ? 0.85 : a;
      out[q] = a;
    }
  }
  return out;
}
// scanline polygon fill into a single-channel max buffer (heat levels)
function authoredFillPoly(buf, W, H, pts, val) {
  let ymin = Infinity, ymax = -Infinity;
  for (const p of pts) { if (p[1] < ymin) ymin = p[1]; if (p[1] > ymax) ymax = p[1]; }
  ymin = Math.max(0, Math.floor(ymin)); ymax = Math.min(H - 1, Math.ceil(ymax));
  const n = pts.length;
  for (let y = ymin; y <= ymax; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < n; i++) {
      const a = pts[i], b = pts[(i + 1) % n];
      if ((a[1] <= yc && b[1] > yc) || (b[1] <= yc && a[1] > yc)) {
        xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
      }
    }
    xs.sort((p, q) => p - q);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      let x0 = Math.max(0, Math.ceil(xs[k])), x1 = Math.min(W - 1, Math.floor(xs[k + 1]));
      for (let x = x0; x <= x1; x++) { const o = y * W + x; if (val > buf[o]) buf[o] = val; }
    }
  }
}
// tongues(n,f,amt): heat polygons (3 levels) blur 2.2 * keep, cream blur 1.2 * keep, demo colour ramp.
function authoredTongues(W, H, anchors, keep, bh, f, amt, k) {
  k = k || 1;
  const heat = new Float32Array(W * H), cream = new Float32Array(W * H);
  const levels = [[1, 1, 110], [0.6, 0.8, 190], [0.3, 0.55, 255]];
  for (const A of anchors) {
    const ax = A[0], ay = A[1], ph = A[2], hot = A[3];
    const jit = new NumpyRng(Math.floor(f) * 131 + Math.floor(ph * 997)).random() - 0.5;
    const fl1 = Math.sin(f * 0.9 + ph * 20) * 0.5 + Math.sin(f * 1.7 + ph * 9) * 0.3 + jit * 0.6;
    const hgt = (0.24 + 0.08 * hot) * bh * (0.75 + 0.3 * fl1) * (0.35 + 0.65 * amt);
    const wid = (9 + 6 * ph) * k;
    for (const [sc_w, sc_h, val] of levels) {
      const L = [], R = [];
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const cx_ = ax + 10 * k * Math.sin(f * 0.55 + ph * 13) * Math.pow(u, 1.4) + 5 * k * Math.sin(u * 6 - f * 0.8 + ph * 7) * u;
        const cy_ = ay - hgt * sc_h * u;
        const ww = wid * sc_w * Math.pow(1 - u, 0.85) * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.6)));
        L.push([cx_ - ww, cy_]); R.push([cx_ + ww, cy_]);
      }
      authoredFillPoly(heat, W, H, L.concat(R.slice().reverse()), val);
      if (val === 255 && hot) {
        // cream centre line on hot tips: width-2 polyline through midpoints i=4..8 (PIL dcr.line width=2)
        const mid = []; for (let i = 4; i < 9; i++) mid.push([(L[i][0] + R[i][0]) / 2, L[i][1]]);
        for (let s = 0; s + 1 < mid.length; s++) {
          const [ax, ay] = mid[s], [bx, by] = mid[s + 1];
          const len = Math.hypot(bx - ax, by - ay), steps = Math.max(1, Math.ceil(len));
          for (let st = 0; st <= steps; st++) {
            const x = ax + (bx - ax) * st / steps, y = ay + (by - ay) * st / steps;
            const xi = Math.round(x), yi = Math.round(y);
            for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
              if (dx * dx + dy * dy > 1.5) continue;
              const xx = xi + dx, yy = yi + dy; if (xx >= 0 && xx < W && yy >= 0 && yy < H) { const o = yy * W + xx; if (255 > cream[o]) cream[o] = 255; }
            }
          }
        }
      }
    }
  }
  const hb = authoredGaussBlur(heat, W, H, 2.2 * k), cb = authoredGaussBlur(cream, W, H, 1.2 * k);
  const tg = new Float32Array(W * H * 3), th = new Float32Array(W * H);
  for (let q = 0; q < W * H; q++) {
    const kk = keep[q];
    const h = hb[q] / 255 * kk, c = cb[q] / 255 * kk;
    th[q] = h * amt;
    const o = q * 3;
    tg[o] = ((0.55 + 0.45 * h) * h + c * 0.55) * amt;
    tg[o + 1] = ((0.12 + 0.62 * h * h) * h + c * 0.5) * amt;
    tg[o + 2] = ((0.03 + 0.15 * h * h * h) * h + c * 0.38) * amt;
  }
  return { tg, th };
}
// EMB_GOLD params (90 x 6) from default_rng(13); draw additive ellipses into an RGB layer.
var authoredEmbGold = null;
function authoredEmbersGold(W, H, layer, t, area, amt, col, rise, size, k) {
  if (!authoredEmbGold) authoredEmbGold = new NumpyRng(13).randomArray(90 * 6);
  const P = authoredEmbGold, [x0, y0, x1, y1] = area;
  for (let i = 0; i < 90; i++) {
    const p0 = P[i * 6], p1 = P[i * 6 + 1], p2 = P[i * 6 + 2], p3 = P[i * 6 + 3], p4 = P[i * 6 + 4], p5 = P[i * 6 + 5];
    const life = (t * (0.25 + 0.3 * p2) + p3) % 1;
    const x = x0 + (x1 - x0) * p0 + 14 * k * Math.sin(t * 2 + p4 * 6);
    const y = y1 - (y1 - y0) * ((p1 + life) % 1) - rise * k * life;
    const a = Math.sin(Math.PI * life) * amt * (0.4 + 0.6 * p5);
    const rr = size * k * (0.6 + p5);
    const cr = Math.round(255 * col[0] * a), cg = Math.round(255 * col[1] * a), cb = Math.round(255 * col[2] * a);
    const xi = Math.round(x), yi = Math.round(y), ri = Math.ceil(rr);
    for (let dy = -ri; dy <= ri; dy++) for (let dx = -ri; dx <= ri; dx++) {
      if (dx * dx + dy * dy > rr * rr) continue;
      const xx = xi + dx, yy = yi + dy; if (xx < 0 || xx >= W || yy < 0 || yy >= H) continue;
      const o = (yy * W + xx) * 3; layer[o] += cr / 255; layer[o + 1] += cg / 255; layer[o + 2] += cb / 255;
    }
  }
}
// demo soft-knee grade: out = fr + add*(1-0.35fr); knee 0.74 -> top 0.97
function authoredGrade(fr, add, W, H) {
  const out = new Float32Array(W * H * 3), KN = 0.74, TOP = 0.97;
  for (let i = 0; i < W * H * 3; i++) {
    let v = fr[i] + add[i] * (1 - 0.35 * fr[i]);
    if (v > KN) v = KN + (1 - Math.exp(-(v - KN) / (TOP - KN))) * (TOP - KN);
    out[i] = v < 0 ? 0 : v > 1 ? 1 : v;
  }
  return out;
}
var authoredNoiseCache = new Map();
function authoredNoise2(seed, sx, sy, FW, FH) {
  const key = seed + ':' + sx + 'x' + sy + ':' + FW + 'x' + FH;
  if (authoredNoiseCache.has(key)) return authoredNoiseCache.get(key);
  const r = new NumpyRng(seed).randomArray(sy * sx);
  const u8 = new Uint8Array(sy * sx);
  for (let i = 0; i < u8.length; i++) u8[i] = Math.floor(r[i] * 255);
  const big = authoredBicubicResize(u8, sx, sy, FW, FH);
  const f = new Float32Array(FW * FH);
  for (let i = 0; i < f.length; i++) f[i] = big[i] / 255;
  if (authoredNoiseCache.size > 24) { const k0 = authoredNoiseCache.keys().next().value; authoredNoiseCache.delete(k0); }
  authoredNoiseCache.set(key, f);
  return f;
}
// Area (box) downsample of an RGB float buffer W2xH2 -> WxH. Used to render the demo fire at the demo's own
// pixel scale (k=1) and bring it to the game buffer, so polygon/blur rasterization matches the demo's scale.
function authoredDownsample3(src, W2, H2, W, H) {
  const out = new Float32Array(W * H * 3), sx = W2 / W, sy = H2 / H;
  for (let y = 0; y < H; y++) {
    const y0 = y * sy, y1 = y0 + sy;
    for (let x = 0; x < W; x++) {
      const x0 = x * sx, x1 = x0 + sx; let r = 0, g = 0, b = 0, wsum = 0;
      for (let yy = Math.floor(y0); yy < Math.ceil(y1) && yy < H2; yy++) {
        const wy = Math.min(y1, yy + 1) - Math.max(y0, yy);
        for (let xx = Math.floor(x0); xx < Math.ceil(x1) && xx < W2; xx++) {
          const w = wy * (Math.min(x1, xx + 1) - Math.max(x0, xx)), o = (yy * W2 + xx) * 3;
          r += src[o] * w; g += src[o + 1] * w; b += src[o + 2] * w; wsum += w;
        }
      }
      const o = (y * W + x) * 3; out[o] = r / wsum; out[o + 1] = g / wsum; out[o + 2] = b / wsum;
    }
  }
  return out;
}

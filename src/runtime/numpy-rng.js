// Exact JS port of numpy.random.default_rng (SeedSequence + PCG64 XSL-RR 128/64).
// Verified bit-for-bit against numpy 2.x: generate_state, random(), integers().
// Used by the Chu Tuoc fire port so the game RNG == the approved demo RNG.
// Classic-script global (folded into battle.html); no ES module exports.
var NumpyRng = (function () {
  const M32 = 0xffffffffn;
  const INIT_A = 0x43b0d7e5n, MULT_A = 0x931e8875n, INIT_B = 0x8b51f9ddn, MULT_B = 0x58f38dedn;
  const MIX_MULT_L = 0xca01f9ddn, MIX_MULT_R = 0x4973f715n, XSHIFT = 16n;
  const PCG_MULT = 0x2360ed051fc65da44385df649fccf645n, M64 = 0xffffffffffffffffn, M128 = (1n << 128n) - 1n;
  function words(n) { n = BigInt(n); const a = []; if (n === 0n) return [0n]; while (n > 0n) { a.push(n & M32); n >>= 32n; } return a; }
  function mix(x, y) { let r = (MIX_MULT_L * x - MIX_MULT_R * y) & M32; r ^= r >> XSHIFT; return r; }
  function mixEntropy(e, ps = 4) {
    const p = new Array(ps).fill(0n); let hc = INIT_A;
    const hm = v => { v ^= hc; hc = (hc * MULT_A) & M32; v = (v * hc) & M32; v ^= v >> XSHIFT; return v; };
    for (let i = 0; i < ps; i++) p[i] = hm(i < e.length ? e[i] : 0n);
    for (let s = 0; s < ps; s++) for (let d = 0; d < ps; d++) if (s !== d) p[d] = mix(p[d], hm(p[s]));
    for (let s = ps; s < e.length; s++) for (let d = 0; d < ps; d++) p[d] = mix(p[d], hm(e[s]));
    return p;
  }
  function genState(pool, nUint64) {
    const n32 = nUint64 * 2; const out = new Array(n32); let hc = INIT_B;
    for (let i = 0; i < n32; i++) { let v = pool[i % pool.length]; v ^= hc; hc = (hc * MULT_B) & M32; v = (v * hc) & M32; v ^= v >> XSHIFT; out[i] = v; }
    const u = []; for (let i = 0; i < nUint64; i++) u.push(out[2 * i] | (out[2 * i + 1] << 32n));
    return u;
  }
  function rotr64(x, r) { r &= 63n; return ((x >> r) | (x << (64n - r))) & M64; }
  return class NumpyRng {
    constructor(seed) {
      const v = genState(mixEntropy(words(seed)), 4);
      this.state = 0n; this.inc = ((((v[2] << 64n) | v[3]) << 1n) | 1n) & M128;
      this._step(); this.state = (this.state + ((v[0] << 64n) | v[1])) & M128; this._step();
      this._has32 = false; this._buf32 = 0n;
    }
    _step() { this.state = (this.state * PCG_MULT + this.inc) & M128; }
    next64() { this._step(); const s = this.state; return rotr64(((s >> 64n) & M64) ^ (s & M64), s >> 122n); }
    next32() { if (this._has32) { this._has32 = false; return this._buf32; } const n = this.next64(); this._has32 = true; this._buf32 = (n >> 32n) & M32; return n & M32; }
    random() { return Number(this.next64() >> 11n) / 9007199254740992; }
    randomArray(n) { const a = new Float64Array(n); for (let i = 0; i < n; i++) a[i] = this.random(); return a; }
    integers(high) {
      const n = BigInt(high);
      if (n <= 0xFFFFFFFFn) {
        const rng = n - 1n, rngExcl = n, threshold = (0xFFFFFFFFn - rng) % rngExcl;
        let m = this.next32() * rngExcl, leftover = m & M32;
        if (leftover < rngExcl) { while (leftover < threshold) { m = this.next32() * rngExcl; leftover = m & M32; } }
        return Number(m >> 32n);
      }
      const rng = n - 1n, rngExcl = n, threshold = (M64 - rng) % rngExcl;
      let m = this.next64() * rngExcl, leftover = m & M64;
      if (leftover < rngExcl) { while (leftover < threshold) { m = this.next64() * rngExcl; leftover = m & M64; } }
      return Number(m >> 64n);
    }
  };
})();
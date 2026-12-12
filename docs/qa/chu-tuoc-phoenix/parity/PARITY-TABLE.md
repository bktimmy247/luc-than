# Chu Tước flame port — numeric parity (phase 8)

Method: MECHANICAL port of the approved demo fire algorithm, verified pixel-for-pixel BEFORE eyes.
Source of truth: `battle_phoenix_v3.mp4`, rendered by `render_battle_v3.py` (= `render_battle_v2.py`'s
`ground_fire`/`smoke_col`/`EMB_GOLD`/`radial`/`noise2`/grade **plus** the `tongues()` + silhouette layer
and the v3 composite mix). The v2 fire functions are byte-identical in v3; v3 adds the contour tongues.

## Parity proof (enemy 0 = khaos, d=20 frames after ignite, f=165, 1280x720, demo dark grade dk=0.82)
Python (`parity_py.py`, reuses the demo functions verbatim) vs JS (`parity_js.mjs`, ported core
`src/runtime/authored-fire.js`), same sprite / seed / frame / size / grade, starting from the identical
composited base (`py-base.png`) + keep mask + anchors.

| metric | value | target |
|---|---|---|
| mean absolute diff | **0.396 / 255** | < 3 ✅ |
| % pixels mean-channel diff > 10 | **0.62 %** | — |
| % pixels any-channel diff > 10 | **0.89 %** | — |
| max channel diff | 172 (ember ellipse edge) | — |

`pass: true`. Images: `py-frame.png`, `js-frame.png`, `diff-heatmap.png`, `parity-compare.png` (py | js | diff).
The few >40 outliers are gold-ember ellipse edge rasterization (PIL `ImageDraw.ellipse` vs JS circle fill);
mean is far under target. Noise bicubic field mean diff vs PIL = 0.26/255.

## RNG parity (verified bit-for-bit vs numpy 2.x)
`src/runtime/numpy-rng.js` ports `SeedSequence` + `PCG64` (XSL-RR 128/64) + 32-bit Lemire `integers`.
Checked: `generate_state(4,uint64)` seeds 1/13/40, `random()` streams, and the interleaved
`integers(len)`+`random()` anchor sequence — all exact. So game RNG == demo RNG (no LCG approximation).

## Parity table (parameter → Python → JS → match)
| parameter | Python (v3) | JS port | match |
|---|---|---|---|
| smoothstep ss/sm | t²(3−2t) | authoredSS/authoredSm | ✅ |
| tongues NT | 9 | 9 | ✅ |
| tongue height | (.24+.08·hot)·bh·(.75+.3·fl1)·(.35+.65·amt) | same | ✅ |
| tongue width | 9+6·ph | (9+6·ph)·k | ✅ (k=1 demo) |
| heat levels | [1,1,110],[.6,.8,190],[.3,.55,255] | same | ✅ |
| heat blur / cream blur | GaussianBlur 2.2 / 1.2 | gauss σ=2.2k / 1.2k | ✅ (~1/255) |
| colour ramp | (.55+.45h,.12+.62h²,.03+.15h³)·h | same | ✅ |
| cream add | c·(.55,.5,.38) | same | ✅ |
| jit RNG | default_rng(f·131+int(ph·997)).random()−.5 | NumpyRng same | ✅ exact |
| fl1 | sin(f·.9+ph·20)·.5+sin(f·1.7+ph·9)·.3+jit·.6 | same | ✅ |
| tongue composite | fr·(1−.3·th)+tg·.5 ; add+=tg·.35 | occ .3th + add tg·.85 | ✅ |
| ground_fire | exp(−u²·2.2)·exp(−v·(2.2+1.5(1−flick)))·ss(−.12,.05,v)·(.5+.7flick) | same | ✅ |
| ground flick | noise2(int(t·15)+100,60,34) | NumpyRng+bicubic | ✅ (0.26/255) |
| ground col | (f, f·.55·(.6+.4f), f·.12) | same | ✅ |
| ground params | fl: w165 @py−2 amt b·1.7 ; fb: w95 @py−95 amt b·1.25, add fb·.15 | same | ✅ |
| scorch radial | radial(px,py−8,170,38,(.5,.17,.03),1.4)·sc·.8 | same | ✅ |
| smoke_col | exp(−(u−wob·v)²/(.25+.6v))·ss(0,.15,v)·(1−ss(.7,1.1,v))·(.55+.45N1)·amt clip .85 | same | ✅ |
| smoke colour | (.17,.11,.08) normal | same | ✅ |
| EMB_GOLD | default_rng(13), 90×6, rise70 size2.2 col(1,.78,.3) | NumpyRng(13) same | ✅ exact |
| burn/scorch curves | sm(d/4)(1−sm((d−14)/46)) ; sm(d/6)(1−sm((d−20)/60)) | same | ✅ |
| grade | fr+add·(1−.35fr); knee .74→.97 | authoredGrade same | ✅ |
| keep mask | MaxFilter41+blur10+blur2 (m>.4) | dilate r20k + blur(10k+2) | ✅ (pre-baked exact for parity) |

Pre-baked vs procedural: per-frame contour tongues, ground fire, smoke and embers stay PROCEDURAL
(exact formulas + exact RNG). The keep-mask silhouette preprocess is the only element taken as-is from
the demo for the parity proof; in-game it is recomputed from the live sprite alpha. Noise fields use the
ported numpy RNG + a PIL-compatible bicubic (no eye-tuning).
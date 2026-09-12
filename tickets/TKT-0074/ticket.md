---
id: TKT-0074
title: Tài khoản + API cùng project Vercel (user/pass và Google email)
status: REVIEW
phase: REVIEW
priority: P0
created: 2026-09-12T07:40:00.000Z
updated: 2026-09-12T07:50:00.000Z
acceptance_ids: ['L74-T1', 'L74-T2', 'L74-T3', 'L74-T4', 'L74-T5', 'L74-T6', 'L74-T7']
required_gates: ["vibelab","tdd"]
affected_paths: ['src/server/app.mjs', 'src/server/store.mjs', 'src/server/crypto.mjs', 'src/server/http.mjs', 'src/ui/net-auth-runtime.js', 'src/ui/net-auth.css', 'scripts/net-auth-v1.mjs', 'scripts/lanes/tkt-0074-auth.mjs', 'scripts/preview-with-api.mjs', 'tests/auth-api.test.mjs', 'tests/net-auth-client.test.mjs', 'docs/qa/L74-AUTH-API/', 'docs/AUTH-VERCEL.md']
resource_locks: ["auth-api"]
parallel_wave: I
depends_on: []
conflicts_with: ['TKT-0059']
branch_hint: work/l74-auth-api-20260912
---
# TKT-0074 — Tài khoản Lục Thần trên một project Vercel

Wave **I**. Owner 12/09: bật tài khoản, microservice hoá **một** project Vercel, user+mật khẩu **và** OAuth email (Google).

## Goal

Cùng origin với game tĩnh:

- `POST /api/register` `POST /api/login` — user 3–16 + mật khẩu, JWT
- `GET /api/auth/oauth/google` + callback + `POST /api/auth/oauth/exchange` — Google email
- `GET|PUT /api/save` `POST /api/profile` `GET /api/rivals` `POST /api/arena/result` `GET|POST /api/chat` `GET /api/leaderboard` — khớp `api()` trong `index.html`
- Wrap `renderNet` / `netAuth`: `NET.server = location.origin`, ẩn ô địa chỉ server, nút Google. **Không sửa `index.html`.**
- Gateway `api/[...path].js` + `src/server/*` (auth / save / social trong một process)

Điền stub `scripts/lanes/tkt-0074-auth.mjs`. Import **sau** Safari.

## Keep (live)

- Hall Trực Tuyến `#hvNetRoot` / `net-3d-runtime.js` / `net-3d.css`
- `netOnline` / `api` / `NET` token·user·server / cloud save / chat poll trong `index.html` — **không đổi nguồn**
- Offline-first: không token vẫn chơi đủ
- `hvRunCommittedTransaction` client

## Non-goals

Không sửa `index.html`. Không sửa `battle.html`. Không sửa `campaign-scene.js`. Không PvP người thật giả lập server. Không IAP. Không mở Combat V2. Không 72 tướng. Không Hermes 27. Không commit `dist/`. Không merge/live tới khi owner gõ `live`.

## Env production (Vercel → Settings → Environment Variables)

- `AUTH_SECRET` — bắt buộc production
- `DATABASE_URL` — Neon/Postgres; không có thì preview dùng file `data/hon-viet-store.json`
- `GOOGLE_CLIENT_ID` `GOOGLE_CLIENT_SECRET` — OAuth email
- `PUBLIC_BASE_URL` — `https://luc-than.vercel.app`

Google redirect URI: `https://luc-than.vercel.app/api/auth/oauth/google/callback`

## Acceptance

- L74-T1: wrap `renderNet` + `netAuth`, ẩn `#netServer`, nút Google, không `document` click
- L74-T2: register/login JWT; trùng user 409; mật khẩu sai 401
- L74-T3: save round-trip bearer
- L74-T4: Google start 302 + callback + exchange
- L74-T5: profile/rivals/chat/leaderboard/arena khớp client
- L74-T6: không sửa `index.html` / `battle.html` / `campaign-scene.js`
- L74-T7: một project Vercel, stub sau safari

Builder → REVIEW. Không tự MERGED/DONE.

# L74 Auth API — evidence

- RED: `tests/auth-api.test.mjs` + `tests/net-auth-client.test.mjs` fail ENOENT trước khi có `src/server` / `api/[...path].js`.
- GREEN: node --test auth + net-auth-client + parallel-lanes wave I.
- Chrome responsive / Safari device: NOT_RUN (API contract + wrap; hall 3D đã live TKT-0059).
- Production env: chờ owner dán `AUTH_SECRET` / `DATABASE_URL` / Google client. Không merge tới `live`.

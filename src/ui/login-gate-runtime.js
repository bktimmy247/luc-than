(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('hvLoginRoot')) return;

  function origin() {
    try { return location.origin; } catch { return ''; }
  }

  function hasSession() {
    return typeof NET === 'object' && !!(NET.token && NET.user);
  }

  function pinServer() {
    if (typeof NET !== 'object') return;
    NET.server = origin();
    if (typeof saveNet === 'function') saveNet();
  }

  const root = document.createElement('section');
  root.id = 'hvLoginRoot';
  root.setAttribute('aria-label', 'Đăng nhập Lục Thần');
  root.innerHTML = `
    <video class="hv-login-video" poster="assets/ui/auth/login-bg.jpg" autoplay muted loop playsinline webkit-playsinline>
      <source src="assets/ui/auth/login-bg.mp4" type="video/mp4">
    </video>
    <div class="hv-login-veil"></div>
    <form class="hv-login-card" id="hvLoginForm" autocomplete="on">
      <p class="hv-login-kicker">Hồn Việt</p>
      <h1>Lục Thần</h1>
      <p class="hv-login-lead">Tạo tài khoản hoặc đăng nhập để vào Thành Chính.</p>
      <label>Tên tài khoản
        <input id="hvLoginUser" name="username" maxlength="16" autocomplete="username" placeholder="3–16 chữ, số, _">
      </label>
      <label>Mật khẩu
        <input id="hvLoginPass" name="password" type="password" autocomplete="current-password" placeholder="Tối thiểu 6 ký tự">
      </label>
      <p class="hv-login-err" id="hvLoginErr" hidden></p>
      <div class="hv-login-row">
        <button type="submit" class="hv-login-btn" data-kind="login">Đăng nhập</button>
        <button type="button" class="hv-login-btn gold" data-kind="register" id="hvLoginReg">Tạo tài khoản</button>
      </div>
      <button type="button" class="hv-login-google" id="hvLoginGoogle" hidden>Đăng nhập Google</button>
    </form>`;
  document.body.append(root);

  const video = root.querySelector('video');
  const errEl = root.querySelector('#hvLoginErr');
  let pending = '';

  function setErr(msg) {
    if (!msg) {
      errEl.hidden = true;
      errEl.textContent = '';
      return;
    }
    errEl.hidden = false;
    errEl.textContent = msg;
  }

  function showLogin() {
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('login-gate-open');
    try { video.muted = true; video.play(); } catch {}
  }

  function hideLogin() {
    root.hidden = true;
    root.classList.remove('is-open');
    document.body.classList.remove('login-gate-open');
    try { video.pause(); } catch {}
  }

  async function enterGame() {
    pinServer();
    if (typeof saveNet === 'function') saveNet();
    hideLogin();
    if (typeof refreshResbar === 'function') refreshResbar();
    if (typeof navTo === 'function') navTo('hub');
    if (typeof netPushProfile === 'function') netPushProfile();
    if (typeof netUploadSave === 'function') netUploadSave(true);
  }

  async function submit(kind) {
    if (pending) return;
    const user = (document.getElementById('hvLoginUser') || {}).value || '';
    const pass = (document.getElementById('hvLoginPass') || {}).value || '';
    setErr('');
    pending = kind;
    try {
      pinServer();
      const path = kind === 'register' ? '/api/register' : '/api/login';
      const r = await fetch(origin() + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user: user.trim(), pass })
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'Không đăng nhập được.');
      NET.token = j.token;
      NET.user = j.user;
      if (kind === 'login' && typeof api === 'function') {
        try {
          const cloud = await api('/api/save');
          if (cloud && cloud.save && typeof migrateSave === 'function') {
            P = migrateSave(cloud.save);
            if (typeof persist === 'function') persist();
          }
        } catch {}
      }
      await enterGame();
    } catch (e) {
      setErr((e && e.message) || 'Không kết nối được. Thử lại.');
    } finally {
      pending = '';
    }
  }

  root.querySelector('#hvLoginForm').addEventListener('submit', ev => {
    ev.preventDefault();
    submit('login');
  });
  root.querySelector('#hvLoginReg').addEventListener('click', () => submit('register'));
  const gBtn = root.querySelector('#hvLoginGoogle');
  gBtn.addEventListener('click', () => { location.href = origin() + '/api/auth/oauth/google'; });

  fetch(origin() + '/api/health').then(r => r.json()).then(j => {
    if (j && j.oauth) gBtn.hidden = false;
  }).catch(() => {});

  if (typeof navTo === 'function') {
    const baseNav = navTo;
    navTo = function navToWithLoginGate(name) {
      if (!hasSession()) {
        showLogin();
        return;
      }
      return baseNav.apply(this, arguments);
    };
  }

  if (typeof netLogout === 'function') {
    const baseOut = netLogout;
    netLogout = function netLogoutWithGate() {
      baseOut.apply(this, arguments);
      showLogin();
    };
  }

  if (hasSession()) hideLogin();
  else {
    showLogin();
    let code = '';
    try { code = new URLSearchParams(location.search).get('net_code') || ''; } catch {}
    if (code) {
      const started = Date.now();
      const tick = setInterval(() => {
        if (hasSession()) {
          clearInterval(tick);
          enterGame();
        } else if (Date.now() - started > 8000) {
          clearInterval(tick);
        }
      }, 80);
    }
  }
})();

(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (document.getElementById('hvLoginRoot')) return;

  const REMEMBER_KEY = 'hv.login.remember';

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

  function playLoginMusic() {
    if (typeof playBgm === 'function') playBgm('maincity');
    else if (window.__MG_BGM && typeof window.__MG_BGM.play === 'function') window.__MG_BGM.play('maincity');
  }

  function loadRemember() {
    try { return JSON.parse(localStorage.getItem(REMEMBER_KEY) || '{}'); } catch { return {}; }
  }

  function saveRemember(user) {
    const on = !!(document.getElementById('hvLoginRemember') || {}).checked;
    if (on && user) localStorage.setItem(REMEMBER_KEY, JSON.stringify({ user, on: true }));
    else localStorage.removeItem(REMEMBER_KEY);
  }

  function userFromGmail(email) {
    const local = String(email || '').split('@')[0].replace(/[^A-Za-z0-9_]/g, '').slice(0, 16);
    if (local.length >= 3) return local;
    return ('hv_' + local).slice(0, 16);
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
      <p class="hv-login-lead">Tạo tài khoản xong thì dùng đúng tài khoản đó để đăng nhập. Nhạc Thành Chính phát ngay tại đây.</p>
      <label>Tên tài khoản
        <input id="hvLoginUser" name="username" maxlength="16" autocomplete="username" placeholder="3–16 chữ, số, _">
      </label>
      <label>Mật khẩu
        <input id="hvLoginPass" name="password" type="password" autocomplete="current-password" placeholder="Tối thiểu 6 ký tự">
      </label>
      <label class="hv-login-gmail-wrap" id="hvLoginGmailWrap" hidden>Gmail
        <input id="hvLoginGmail" name="email" type="email" autocomplete="email" placeholder="ban@gmail.com">
      </label>
      <label class="hv-login-check"><input type="checkbox" id="hvLoginRemember"> Ghi nhớ tài khoản</label>
      <label class="hv-login-check"><input type="checkbox" id="hvLoginTerms"> Tôi đồng ý với <button type="button" class="hv-login-link" id="hvLoginTermsOpen">điều khoản game online</button></label>
      <p class="hv-login-err" id="hvLoginErr" hidden></p>
      <div class="hv-login-row">
        <button type="submit" class="hv-login-btn" data-kind="login">Đăng nhập</button>
        <button type="button" class="hv-login-btn gold" data-kind="register" id="hvLoginReg">Tạo tài khoản</button>
      </div>
      <button type="button" class="hv-login-google" id="hvLoginGoogle">Tạo tài khoản bằng Gmail</button>
    </form>
    <aside class="hv-login-sheet" id="hvLoginTermsSheet" hidden>
      <h2>Điều khoản game online</h2>
      <div class="hv-login-sheet-body">
        <p>Lục Thần / Hồn Việt là game nhập vai. Tài khoản dùng để vào Thành Chính, lưu tiến trình và chơi online.</p>
        <p>Không mua bán tài khoản, không gian lận, không quấy rối người chơi khác.</p>
        <p>Dữ liệu máy chủ có thể bảo trì. Chơi có trách nhiệm, tôn trọng văn hoá Việt trên sân chơi.</p>
        <p>Bấm đồng ý nghĩa là anh chấp nhận điều khoản này để tạo và đăng nhập tài khoản.</p>
      </div>
      <button type="button" class="hv-login-btn gold" id="hvLoginTermsClose">Đóng</button>
    </aside>`;
  document.body.append(root);

  const video = root.querySelector('video');
  const errEl = root.querySelector('#hvLoginErr');
  const gmailWrap = root.querySelector('#hvLoginGmailWrap');
  const sheet = root.querySelector('#hvLoginTermsSheet');
  let pending = '';
  let oauthOn = false;

  const remembered = loadRemember();
  if (remembered.user) {
    const u = root.querySelector('#hvLoginUser');
    if (u) u.value = remembered.user;
    const box = root.querySelector('#hvLoginRemember');
    if (box) box.checked = true;
  }

  function setErr(msg) {
    if (!msg) {
      errEl.hidden = true;
      errEl.textContent = '';
      return;
    }
    errEl.hidden = false;
    errEl.textContent = msg;
  }

  function termsOk() {
    return !!(document.getElementById('hvLoginTerms') || {}).checked;
  }

  function showLogin() {
    root.hidden = false;
    root.classList.add('is-open');
    document.body.classList.add('login-gate-open');
    try { video.muted = true; video.play(); } catch {}
    playLoginMusic();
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
    playLoginMusic();
    if (typeof navTo === 'function') navTo('hub');
    if (typeof netPushProfile === 'function') netPushProfile();
    if (typeof netUploadSave === 'function') netUploadSave(true);
  }

  async function postAuth(path, payload) {
    const r = await fetch(origin() + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Không đăng nhập được.');
    return j;
  }

  async function loginWith(user, pass) {
    const j = await postAuth('/api/login', { user, pass });
    NET.token = j.token;
    NET.user = j.user;
    saveRemember(j.user);
    if (typeof api === 'function') {
      try {
        const cloud = await api('/api/save');
        if (cloud && cloud.save && typeof migrateSave === 'function') {
          P = migrateSave(cloud.save);
          if (typeof persist === 'function') persist();
        }
      } catch {}
    }
    await enterGame();
  }

  async function submit(kind) {
    if (pending) return;
    if (!termsOk()) {
      setErr('Cần đồng ý điều khoản game online.');
      return;
    }
    let user = ((document.getElementById('hvLoginUser') || {}).value || '').trim();
    const pass = (document.getElementById('hvLoginPass') || {}).value || '';
    const gmail = ((document.getElementById('hvLoginGmail') || {}).value || '').trim();
    if (gmail) user = userFromGmail(gmail);
    setErr('');
    pending = kind;
    try {
      pinServer();
      if (kind === 'register') {
        await postAuth('/api/register', { user, pass, email: gmail || undefined });
        setErr('Tạo tài khoản xong. Đang đăng nhập bằng tài khoản vừa tạo…');
      }
      await loginWith(user, pass);
    } catch (e) {
      setErr((e && e.message) || 'Không kết nối được. Thử lại.');
    } finally {
      pending = '';
    }
  }

  root.addEventListener('pointerdown', playLoginMusic);
  root.querySelector('#hvLoginForm').addEventListener('submit', ev => {
    ev.preventDefault();
    submit('login');
  });
  root.querySelector('#hvLoginReg').addEventListener('click', () => submit('register'));
  root.querySelector('#hvLoginTermsOpen').addEventListener('click', () => { sheet.hidden = false; });
  root.querySelector('#hvLoginTermsClose').addEventListener('click', () => { sheet.hidden = true; });
  const gBtn = root.querySelector('#hvLoginGoogle');
  gBtn.addEventListener('click', () => {
    if (!termsOk()) {
      setErr('Cần đồng ý điều khoản game online.');
      return;
    }
    if (oauthOn) {
      location.href = origin() + '/api/auth/oauth/google';
      return;
    }
    gmailWrap.hidden = false;
    setErr('Nhập Gmail + mật khẩu, rồi bấm Tạo tài khoản.');
    const mail = document.getElementById('hvLoginGmail');
    if (mail) mail.focus();
  });

  fetch(origin() + '/api/health').then(r => r.json()).then(j => {
    oauthOn = !!(j && j.oauth);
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

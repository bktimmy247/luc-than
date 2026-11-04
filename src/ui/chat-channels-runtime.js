// Owner 2026-11-04: kenh chat that qua server: Thế Giới / Bang Hội / Gia Tộc / Hệ Thống.
// Bang Hoi + Gia Toc la nhom tren server (tao / gia nhap / roi). Offline -> giu man chat cu.
(() => {
  if (typeof document === 'undefined' || typeof renderChat !== 'function') return;
  const CH = [
    { k: 'world', label: 'Thế Giới', ic: '🌏', hint: 'Kênh chung của toàn giang hồ.' },
    { k: 'guild', label: 'Bang Hội', ic: '🏯', hint: 'Chỉ thành viên trong bang mới thấy.' },
    { k: 'clan', label: 'Gia Tộc', ic: '🏮', hint: 'Chỉ người trong gia tộc mới thấy.' },
    { k: 'sys', label: 'Hệ Thống', ic: '📢', hint: 'Loa hệ thống: chiêu mộ SSR, báu vật, vận may lớn.' }
  ];
  try {
    CHAT_CHANNELS.world.label = 'Thế Giới'; CHAT_CHANNELS.world.ic = '🌏'; CHAT_CHANNELS.world.hint = CH[0].hint;
  } catch (_) {}
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const S = { ch: 'world', msgs: { world: [], guild: [], clan: [], sys: [] }, last: { world: 0, guild: 0, clan: 0, sys: 0 },
    mine: { guild: null, clan: null }, list: { guild: [], clan: [] }, loaded: false, busy: false };
  const online = () => { try { return typeof netOnline === 'function' && netOnline(); } catch (_) { return false; } };
  const me = () => (typeof NET === 'object' && NET.user) || '';

  async function info(kind) {
    const j = await api('/api/guild?kind=' + kind);
    S.mine.guild = j.guild || null; S.mine.clan = j.clan || null; S.list[kind] = j.list || [];
  }
  async function pull(ch) {
    if ((ch === 'guild' || ch === 'clan') && !S.mine[ch]) return false;
    const j = await api('/api/chat?channel=' + ch + '&since=' + S.last[ch]);
    const add = j.messages || [];
    S.last[ch] = Math.max(S.last[ch], j.last || 0);
    if (!add.length) return false;
    S.msgs[ch] = S.msgs[ch].concat(add).slice(-80);
    return true;
  }

  const base = renderChat;
  renderChat = function renderChatChannels() {
    if (!online()) return base.apply(this, arguments);
    const b = document.getElementById('chatBody');
    if (!b) return;
    if (!S.loaded) { S.loaded = true; Promise.all([info('guild'), info('clan')]).then(() => pull(S.ch)).catch(() => {}).finally(() => paint()); }
    paint();
  };

  function groupPanel(kind) {
    const label = kind === 'guild' ? 'bang' : 'gia tộc';
    const list = S.list[kind] || [];
    const rows = list.length ? list.map(g => `<div class="hv-cc-g"><b>${esc(g.name)}</b><small>${g.members} người · chủ ${esc(g.owner)}</small>
        <button type="button" class="hv-cc-btn" data-cc-join="${esc(g.id)}">Gia nhập</button></div>`).join('')
      : `<p class="hv-cc-empty">Chưa có ${label} nào. Đại hiệp hãy lập ${label} đầu tiên!</p>`;
    return `<div class="hv-cc-join">
      <p class="hv-cc-hint">Đại hiệp chưa vào ${label}. Gia nhập hoặc tự lập ${label} để mở kênh này.</p>
      <div class="hv-cc-list">${rows}</div>
      <form class="hv-cc-make" data-cc-make="${kind}">
        <input name="name" maxlength="18" minlength="2" placeholder="Tên ${label} (2–18 ký tự)" required>
        <button type="submit" class="hv-cc-btn gold">Lập ${label}</button>
      </form>
    </div>`;
  }

  function paint() {
    const b = document.getElementById('chatBody');
    if (!b || !online()) return;
    const ch = S.ch;
    const tabs = CH.map(c => `<button type="button" class="hv-cc-tab${c.k === ch ? ' on' : ''}" data-cc-tab="${c.k}">${c.ic} ${c.label}</button>`).join('');
    const needGroup = (ch === 'guild' || ch === 'clan') && !S.mine[ch];
    const head = (ch === 'guild' || ch === 'clan') && S.mine[ch]
      ? `<div class="hv-cc-head"><b>${esc(S.mine[ch].name)}</b><small>${S.mine[ch].members || 1} người</small>
          <button type="button" class="hv-cc-btn ghost" data-cc-leave="${ch}">Rời</button></div>` : '';
    const msgs = S.msgs[ch].map(m => {
      const sys = m.kind === 'sys';
      const mine = !sys && m.user === me();
      return `<div class="hv-cc-m${sys ? ' sys' : ''}${mine ? ' me' : ''}"><b>${esc(sys ? '📢 Hệ Thống' : m.user)}</b><span>${esc(m.text)}</span></div>`;
    }).join('') || `<p class="hv-cc-empty">${esc(CH.find(c => c.k === ch).hint)}</p>`;
    const input = ch === 'sys' || needGroup ? '' : `<form class="hv-cc-send" data-cc-send>
        <input name="text" maxlength="160" autocomplete="off" placeholder="Nhắn ${esc(CH.find(c => c.k === ch).label)}…" required>
        <button type="submit" class="hv-cc-btn gold">Gửi</button></form>`;
    b.innerHTML = `<div class="hv-cc" data-ch="${ch}"><nav class="hv-cc-tabs">${tabs}</nav>${head}
      <div class="hv-cc-feed">${needGroup ? groupPanel(ch) : msgs}</div>${input}</div>`;
    const feed = b.querySelector('.hv-cc-feed');
    if (feed && !needGroup) feed.scrollTop = feed.scrollHeight;
  }

  document.addEventListener('click', async ev => {
    const t = ev.target.closest('[data-cc-tab],[data-cc-join],[data-cc-leave]');
    if (!t || !online()) return;
    ev.preventDefault();
    try {
      if (t.dataset.ccTab) {
        S.ch = t.dataset.ccTab; paint();
        if (S.ch === 'guild' || S.ch === 'clan') { await info(S.ch).catch(() => {}); paint(); }
        if (await pull(S.ch).catch(() => false)) paint();
      }
      else if (t.dataset.ccJoin) { await api('/api/guild/join', 'POST', { id: t.dataset.ccJoin }); await info(S.ch); await pull(S.ch); paint(); toast?.('Đã gia nhập!'); }
      else if (t.dataset.ccLeave) { await api('/api/guild/leave', 'POST', { kind: t.dataset.ccLeave }); S.msgs[t.dataset.ccLeave] = []; S.last[t.dataset.ccLeave] = 0; await info(t.dataset.ccLeave); paint(); }
    } catch (e) { toast?.(e.message || 'Lỗi mạng'); }
  });
  document.addEventListener('submit', async ev => {
    const f = ev.target;
    if (!f.matches || !(f.matches('[data-cc-send]') || f.matches('[data-cc-make]'))) return;
    ev.preventDefault();
    if (S.busy) return; S.busy = true;
    try {
      if (f.matches('[data-cc-send]')) {
        const text = f.text.value.trim();
        if (!text) return;
        await api('/api/chat', 'POST', { text, channel: S.ch });
        f.text.value = '';
        await pull(S.ch); paint();
        try { socialTrackPost?.(); } catch (_) {}
      } else {
        const kind = f.dataset.ccMake;
        await api('/api/guild/create', 'POST', { name: f.name.value.trim(), kind });
        await info(kind); await pull(kind); paint(); toast?.(kind === 'guild' ? 'Đã lập bang!' : 'Đã lập gia tộc!');
      }
    } catch (e) { toast?.(e.message || 'Lỗi mạng'); }
    finally { S.busy = false; }
  });
  setInterval(async () => {
    if (!online() || typeof ST !== 'object' || ST.screen !== 'chat') return;
    try { if (await pull(S.ch)) paint(); } catch (_) {}
  }, 4000);
  window.HV_CHAT_CHANNELS = { state: S, paint, pull, info };
})();

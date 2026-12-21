// Owner 2026-11-12: man Tro Chuyen kieu giay thuy mac (mau 2 da duyet), du 6 kenh khi offline.
// Owner 21/12/2026 "ko chat giả nữa": offline khong con tin nhan dung san, hao huu gia hay tra loi tu dong.
// Offline: cac kenh chat bao that la chua noi may chu; Hệ Thống chi hien loa that tu chinh tran cua nguoi choi.
// Online: de chat-channels-runtime (#hvChat2) xu ly, CSS dung chung giao dien.
(() => {
  if (typeof document === 'undefined' || typeof renderChat !== 'function') return;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const online = () => { try { return typeof netOnline === 'function' && netOnline(); } catch (_) { return false; } };
  const fixName = t => String(t || '').replace(/Kênh Giang Hồ/g, 'Kênh Giang Hồ');

  const TABS = [
    { k: 'world', label: 'Thế Giới', base: true },
    { k: 'guild', label: 'Bang Hội', base: true },
    { k: 'team', label: 'Tổ Đội', base: true },
    { k: 'friend', label: 'Hảo Hữu' },
    { k: 'sys', label: 'Hệ Thống' }
  ];
  const FLAVOR = /Chào mừng tới Kênh Giang Hồ|đã mở\. Dùng nơi này|đã mở\. Đây là nơi/;
  const isSys = m => !!m && !m.me && !m.heroId && !String(m.channel || '').startsWith('friend:') && !FLAVOR.test(m.text || '');
  const OFFLINE = 'Chưa nối máy chủ. Đăng nhập để trò chuyện với người chơi thật.';
  const st = { tab: null, quick: false };

  const root = document.createElement('section');
  root.id = 'hvChatInk'; root.hidden = true;
  root.setAttribute('aria-label', 'Trò chuyện');
  document.body.append(root);

  const baseCh = () => (P.social && P.social.channel) || 'world';
  const cur = () => st.tab || baseCh();
  function banner() {
    const hit = [...(P.chat || [])].reverse().find(m => isSys(m) && /Chúc mừng/i.test(m.text || ''));
    return hit ? hit.text : 'Chào mừng đại hiệp tới Kênh Giang Hồ';
  }

  function row(m) {
    return `<div class="ck-sys"><b>${esc(String(m.who || 'Hệ thống').replace(/^📣\s*/, ''))}</b><span>${esc(fixName(m.text))}</span></div>`;
  }

  function feedFor(k) {
    const all = P.chat || [];
    if (k === 'sys') {
      const list = all.filter(isSys).slice(-60);
      return { html: list.map(row).join('') || '<p class="ck-empty">Chưa có thông báo. Rèn ra đồ SSR hay chiêu mộ tướng hiếm sẽ được loa báo ở đây.</p>', canType: false, title: 'Loa hệ thống' };
    }
    if (k === 'friend') return { html: `<p class="ck-empty">${OFFLINE}</p>`, canType: false, title: 'Hảo hữu' };
    // Thế Giới / Bang Hội / Tổ Đội chi co nguoi that qua may chu: offline thi noi that, khong dung tin.
    return { html: `<p class="ck-empty">${OFFLINE}</p>`, canType: false, title: '' };
  }

  function paint() {
    const k = cur();
    const tabs = TABS.map(t => {
      const open = !t.base || typeof chatChannelOpen !== 'function' || chatChannelOpen(t.k);
      const u = t.base && typeof socialUnread === 'function' && t.k !== k ? socialUnread(t.k) : 0;
      return `<button type="button" class="ck-tab${t.k === k ? ' on' : ''}" data-ck-tab="${t.k}" ${open ? '' : 'disabled'}>${t.label}${u ? `<i>${u}</i>` : ''}</button>`;
    }).join('');
    const f = feedFor(k);
    root.innerHTML = `<div class="ck">
      <header class="ck-top"><button type="button" class="ck-back" data-ck-close aria-label="Về Thành Chính">‹</button>
        <h2 class="ck-title">Trò Chuyện</h2></header>
      <nav class="ck-tabs">${tabs}</nav>
      <div class="ck-banner"><span>${esc(f.title || banner())}</span></div>
      <div class="ck-feed">${f.html}</div>
      <div class="ck-quick"${st.quick && f.canType ? '' : ' hidden'}>${['Chào các huynh đệ!', 'Ai đi Boss không?', 'Đa tạ!', 'Chúc mừng!', 'Lập tổ đội nào!'].map(q => `<button type="button" data-ck-q="${esc(q)}">${q}</button>`).join('')}</div>
      <form class="ck-input${f.canType ? '' : ' off'}" data-ck-send>
        <button type="button" class="ck-emo" data-ck-emo aria-label="Câu nhanh" ${f.canType ? '' : 'disabled'}>☺</button>
        <input name="text" maxlength="160" autocomplete="off" placeholder="${f.canType ? 'Nhập tin nhắn...' : (k === 'sys' ? 'Kênh này chỉ để xem' : 'Đăng nhập để trò chuyện')}" ${f.canType ? '' : 'disabled'}>
        <button type="submit" class="ck-send" ${f.canType ? '' : 'disabled'}>Gửi</button>
      </form></div>`;
    const el = root.querySelector('.ck-feed'); if (el) el.scrollTop = el.scrollHeight;
  }

  const prev = renderChat;
  renderChat = function renderChatInk() {
    if (online()) { root.hidden = true; document.body.classList.remove('chat-ink-open'); return prev.apply(this, arguments); }
    try { prev.apply(this, arguments); } catch (_) {}
    if (ST.screen !== 'chat') return;
    const old = document.getElementById('hvChatRoot'); if (old) old.style.visibility = 'hidden';
    root.hidden = false; document.body.classList.add('chat-ink-open');
    paint();
  };

  const close = () => { if (typeof navTo === 'function') navTo('hub'); };
  const baseShow = showScreen;
  showScreen = function showScreenChatInk(n) {
    baseShow.apply(this, arguments);
    if (ST.screen !== 'chat' && !root.hidden) {
      root.hidden = true; document.body.classList.remove('chat-ink-open');
      const old = document.getElementById('hvChatRoot'); if (old) old.style.visibility = '';
    }
  };

  root.addEventListener('click', ev => {
    const t = ev.target.closest('[data-ck-tab],[data-ck-close],[data-ck-emo],[data-ck-q]');
    if (!t) return;
    ev.preventDefault();
    if (t.matches('[data-ck-close]')) return close();
    if (t.matches('[data-ck-emo]')) { st.quick = !st.quick; const q = root.querySelector('.ck-quick'); if (q) q.hidden = !st.quick; return; }
    if (t.matches('[data-ck-q]')) { const i = root.querySelector('.ck-input input'); i.value = t.dataset.ckQ; i.focus(); st.quick = false; root.querySelector('.ck-quick').hidden = true; return; }
    if (t.matches('[data-ck-tab]')) {
      const k = t.dataset.ckTab, def = TABS.find(x => x.k === k);
      if (def && def.base) { st.tab = null; if (k === baseCh()) paint(); else setChatChannel(k); }
      else { st.tab = k; paint(); }
    }
  });
  root.addEventListener('submit', ev => {
    ev.preventDefault();
    const i = ev.target.text; const text = (i.value || '').trim(); if (!text) return;
    if (typeof sendChat === 'function' && sendChat(text)) i.value = '';
  });
  window.HV_CHAT_INK = { paint, state: st };
})();

// Owner 12/11 18:41: gom tab kenh thanh 1 nut so xuong (offline #hvChatInk + online #hvChat2).
(() => {
  const wrap = (box, tabSel) => {
    if (!box || box.querySelector('.ck-pick')) return;
    const tabs = [...box.querySelectorAll(tabSel)];
    if (!tabs.length) return;
    const on = tabs.find(t => t.classList.contains('on') || t.classList.contains('active') || t.getAttribute('aria-selected') === 'true') || tabs[0];
    const label = (on.childNodes[0] && on.childNodes[0].textContent || on.innerText).trim();
    const unread = tabs.filter(t => t !== on).reduce((s, t) => s + (parseInt((t.querySelector('i,.badge,.c2-badge') || {}).textContent, 10) || 0), 0);
    const drop = document.createElement('div'); drop.className = 'ck-drop';
    tabs.forEach(t => drop.append(t));
    const pick = document.createElement('button'); pick.type = 'button'; pick.className = 'ck-pick';
    pick.innerHTML = '<span>' + label.replace(/[<>&]/g, '') + '</span><i>▾</i>' + (unread ? '<b>' + unread + '</b>' : '');
    pick.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); box.classList.toggle('open'); });
    drop.addEventListener('click', () => box.classList.remove('open'));
    box.append(pick, drop);
  };
  const run = () => {
    wrap(document.querySelector('#hvChatInk .ck-tabs'), '.ck-tab');
    wrap(document.querySelector('#hvChat2 .c2-rail'), '.c2-ch');
  };
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
  document.addEventListener('click', e => { if (!e.target.closest('.ck-tabs,.c2-rail')) document.querySelectorAll('.ck-tabs.open,.c2-rail.open').forEach(x => x.classList.remove('open')); });
})();
// Owner 12/11 18:53: khung chat nhanh o Thanh Chinh (tren thanh dock) — tang tuong tac.
(() => {
  if (typeof document === 'undefined' || typeof chatPush !== 'function') return;
  const esc = t => String(t == null ? '' : t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const online = () => { try { return typeof netOnline === 'function' && netOnline(); } catch (_) { return false; } };
  const QUICK = ['Chào các huynh đệ!', 'Ai đi Săn Boss không?', 'Lập tổ đội đánh tháp nào!', 'Vừa rèn được đồ ngon 😎', 'Đa tạ!'];
  const box = document.createElement('div');
  box.id = 'hvHubChat'; box.hidden = true;
  box.innerHTML = '<button type="button" class="hc-feed" aria-label="Mở Trò chuyện"></button>'
    + '<button type="button" class="hc-say" aria-label="Nói nhanh">💬</button>'
    + '<div class="hc-quick" hidden>' + QUICK.map(q => '<button type="button" data-hc-q="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>';
  const feed = box.querySelector('.hc-feed'), quick = box.querySelector('.hc-quick');
  let lastKey = '';

  // Owner 21/12/2026 "ko chat giả nữa": o Thanh Chinh chi hien tin that — nguoi choi that tu may chu (kenh Thế Giới)
  // va loa that tu chinh tran cua nguoi choi. Khong con cu dan noi ngam.
  const FLAVOR = /Chào mừng tới Kênh Giang Hồ|đã mở\. Dùng nơi này|đã mở\. Đây là nơi/;
  const realLocal = m => !!m && !m.me && !m.heroId && !String(m.channel || '').startsWith('friend:') && !FLAVOR.test(m.text || '');
  let world = [], worldLast = 0, worldBusy = false;
  async function pullWorld() {
    if (worldBusy || box.hidden || !online() || typeof api !== 'function') return;
    worldBusy = true;
    try {
      const j = await api('/api/chat?channel=world&since=' + worldLast);
      worldLast = Math.max(worldLast, j.last || 0);
      const add = (j.messages || []).filter(m => m && m.kind !== 'sys');
      if (add.length) { world = world.concat(add).slice(-2); paint(); }
    } catch (_) {} finally { worldBusy = false; }
  }
  const lineOf = m => m.user
    ? '<div class="hc-line"><i class="hc-t wd">Thế giới</i><b>' + esc(m.user === ((typeof NET === 'object' && NET.user) || '') ? 'Ta' : m.user) + ':</b> <span>' + esc(m.text) + '</span></div>'
    : '<div class="hc-line"><i class="hc-t sys">Hệ thống</i><span>' + esc(m.text) + '</span></div>';
  function paint() {
    const list = (online() ? world.map(m => ({ ...m, t: Number(m.t) || 0 })) : []).concat((P.chat || []).filter(realLocal)).sort((a, b) => (a.t || 0) - (b.t || 0)).slice(-2);
    const key = list.map(m => m.t + m.text).join('|');
    if (key === lastKey) return;
    lastKey = key;
    feed.innerHTML = list.length ? list.map(lineOf).join('')
      : '<div class="hc-line"><i class="hc-t wd">Thế giới</i><span>' + (online() ? 'Chạm để trò chuyện cùng giang hồ…' : 'Đăng nhập để trò chuyện với người chơi thật') + '</span></div>';
    feed.classList.remove('bump'); void feed.offsetWidth; feed.classList.add('bump');
  }
  function place() {
    const hub = document.querySelector('#hubScreen .art-hub'), dock = hub && hub.querySelector('.art-dock');
    if (!hub || !dock) return false;
    if (box.parentElement !== hub) hub.append(box);
    box.style.bottom = (hub.clientHeight - dock.offsetTop + 6) + 'px';
    return true;
  }
  function sync() {
    const on = typeof ST === 'object' && ST.screen === 'hub' && place();
    box.hidden = !on;
    if (on) { paint(); pullWorld(); }
  }
  setInterval(() => { if (!box.hidden) paint(); }, 1500);
  setInterval(() => { if (!document.hidden) pullWorld(); }, 10000);

  feed.addEventListener('click', () => { if (typeof navTo === 'function') navTo('chat'); });
  box.querySelector('.hc-say').addEventListener('click', e => { e.stopPropagation(); quick.hidden = !quick.hidden; });
  quick.addEventListener('click', e => {
    const b = e.target.closest('[data-hc-q]'); if (!b) return;
    quick.hidden = true;
    if (typeof navTo === 'function') navTo('chat');
  });
  document.addEventListener('click', e => { if (!e.target.closest('#hvHubChat')) quick.hidden = true; });

  const baseShow = showScreen;
  showScreen = function showScreenHubChat() { const r = baseShow.apply(this, arguments); setTimeout(sync, 0); return r; };
  window.addEventListener('resize', () => { if (!box.hidden) place(); });
  setTimeout(sync, 300);
  window.HV_HUB_CHAT = { sync, paint };
})();
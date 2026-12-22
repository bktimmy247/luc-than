/* Owner 2026-11-04: chi o che do QA (?qa=unlock-all) - nap thu ngoc/vang de kiem man quay */
(() => {
  if (typeof document === 'undefined') return;
  if (!/[?&]qa=unlock-all/.test(location.search)) return;
  const add = () => {
    // QA unlock-all: mọi tướng đều coi như đã sở hữu, để đổi đội hình sang tướng mới được.
    // (normalizeSquad bỏ qua tướng chưa owned, nên trước đây trận sau vẫn giữ đội cũ.)
    try {
      if (typeof P === 'object' && P && typeof DATA === 'object' && DATA && DATA.heroes) {
        let changed = false;
        for (const id of Object.keys(DATA.heroes)) {
          if (!P.heroes[id]) P.heroes[id] = { level: 1 };
          if (!P.heroes[id].owned) { P.heroes[id].owned = true; changed = true; }
          if (!(Number(P.heroes[id].level) > 0)) P.heroes[id].level = 1;
        }
        if (changed) {
          try { if (typeof teamPicks !== 'undefined') teamPicks = null; } catch (_) {}
          try { if (typeof persist === 'function') persist(); } catch (_) {}
        }
      }
    } catch (_) {}
    if (document.getElementById('hvQaGrant')) return;
    const b = document.createElement('button');
    b.id = 'hvQaGrant';
    b.type = 'button';
    b.textContent = 'QA +9999';
    Object.assign(b.style, {
      position: 'fixed', right: '10px', bottom: 'calc(96px + env(safe-area-inset-bottom))',
      zIndex: 999, background: '#2f8a64', color: '#fff', border: '1px solid #9fe0c0',
      borderRadius: '999px', padding: '8px 14px', fontWeight: '800', fontSize: '13px'
    });
    b.onclick = () => {
      try { P.gems = (Number(P.gems) || 0) + 9999; P.gold = (Number(P.gold) || 0) + 99999; } catch (_) {}
      // Owner 2026-11-12: cấp đủ nguyên liệu Rèn (Tinh/Hoạt) để test chế đồ + cường hoá.
      try { P.tinh = (Number(P.tinh) || 0) + 9999; P.hoat = (Number(P.hoat) || 0) + 9999; } catch (_) {}
      // Owner 21/12/2026: thêm Thể Lực để test xuất chiến, Tháp, Săn Boss không bị hết.
      try { P.stamina = (Number(P.stamina) || 0) + 9999; P.staminaTickAt = Date.now(); } catch (_) {}
      // Owner 2026-11-21: link QA phải cho đổi sang MỌI tướng, không chỉ 6 tướng đang sở hữu —
      // normalizeSquad loại tướng chưa owned nên trước đây đổi đội không được.
      try { if (typeof DATA === 'object' && DATA.heroes) for (const id of Object.keys(DATA.heroes)) { P.heroes[id] = { ...(P.heroes[id] || {}), owned: true, level: Math.max(1, Number(P.heroes[id]?.level) || 1) }; } } catch (_) {}
      try { if (typeof teamPicks !== 'undefined') teamPicks = null; } catch (_) {}
      try { if (typeof renderForge === 'function' && document.querySelector('.fa-root')) renderForge(); } catch (_) {}
      try { if (typeof persist === 'function') persist(); } catch (_) {}
      try { if (typeof refreshResbar === 'function') refreshResbar(); } catch (_) {}
      try { if (typeof renderSummon === 'function') renderSummon(); } catch (_) {}
      b.textContent = 'QA +9999 ✓';
      setTimeout(() => { b.textContent = 'QA +9999'; }, 1200);
    };
    document.body.append(b);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add);
  else add();
  setInterval(add, 2000);
})();

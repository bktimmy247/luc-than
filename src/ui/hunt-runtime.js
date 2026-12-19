(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareHuntSettle !== 'function') return;

  function commitHunt(next, commandId, source) {
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    const apply = player => {
      if (next.hunt) player.hunt = next.hunt;
      if (next.gold != null) player.gold = next.gold;
      if (next.gems != null) player.gems = next.gems;
      if (next.so != null) player.so = next.so;
      if (next.stamina != null) player.stamina = next.stamina;
      if (next.shards) player.shards = next.shards;
      if (next.gearDrop) {
        player.gearPity = { ...player.gearPity, hunt: next.gearDrop.pity };
        player.gearDay = { ...player.gearDay, [next.gearDrop.key]: next.gearDrop.hits };
        player.itemSeq = next.gearDrop.item.uid;
        player.inventory = [...(player.inventory || []), next.gearDrop.item];
      }
      return { ok: true, gearUid: next.gearDrop?.item.uid ?? null };
    };
    if (!run) {
      if (next.gearDrop) return { ok: false, code: 'NO_SETTLEMENT_OWNER' };
      apply(P);
      persist?.();
      return { ok: true };
    }
    return run({
      commandId: commandId || (source + ':' + (P.revision || 0)),
      source,
      reason: 'hunt',
      mutate: apply
    });
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function dayNow() {
    return typeof today === 'function' ? today() : 0;
  }

  function cost() {
    return (typeof HUNT === 'object' && HUNT.cost) || HUNT_COST;
  }

  function heroName(id) {
    return DATA?.heroes?.[id]?.name || id || 'Kẻ Mất Ngủ';
  }

  function adoptDay() {
    const opened = prepareHuntDay(P, { day: dayNow() });
    if (opened.ok && opened.hunt) {
      P.hunt = opened.hunt;
      if (opened.refreshed) persist?.();
    }
    return P.hunt;
  }

  function deliver(result) {
    (result.toasts || []).forEach(t => toast?.(t));
    if (result.toast && !(result.toasts || []).includes(result.toast)) toast?.(result.toast);
    (result.mails || []).forEach(m => sendMail?.(m.from || 'Đội Săn Boss', m.title, m.body, { gold: m.gold || 0 }));
    (result.journals || []).forEach(line => addJournal?.(line));
    if (result.chat) chatSys?.(result.chat);
  }

  function battleSnapshot() {
    const foes = (typeof S === 'object' && Array.isArray(S.foes)) ? S.foes : [];
    const boss = foes.find(f => f.id === 'huntboss');
    if (!boss) return null;
    return {
      dmg: Math.max(0, (boss.hpMax || 0) - Math.max(0, boss.hp || 0)),
      killed: (boss.hp || 0) <= 0,
      addsDown: ['add1', 'add2'].every(id => {
        const x = foes.find(f => f.id === id);
        return !!x && x.hp <= 0;
      }),
      hpMax: boss.hpMax || 0
    };
  }

  function honVietSelect(id) {
    const result = prepareSelectContract(P, { id, day: dayNow() });
    if (!result.ok) {
      toast?.(result.message);
      return result;
    }
    if (commitHunt(result, 'hunt.contract:' + id + ':' + dayNow(), 'hunt.contract').ok) {
      renderHunt();
    }
    return result;
  }

  function honVietStart() {
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareHuntStart(P, {
      day: dayNow(),
      stamina: P.stamina,
      chapters: P.clearedChapters
    });
    if (!result.ok) {
      toast?.(result.message);
      return result;
    }
    const startKey = dayNow() + ':' + (P.hunt?.attempts || 0);
    const tx = commitHunt(result, 'hunt.start:' + startKey, 'hunt.start');
    if (!tx.ok || tx.duplicate) return { ...tx, ok: false, code: 'HUNT_START_NOT_SAVED' };
    questProgress?.('hunt', 1);
    refreshResbar?.();
    if (typeof DATA === 'object') DATA.encounters.__hunt = result.encounter;
    if (typeof ST === 'object') {
      ST.mode = 'hunt';
      ST.huntTurns = 0;
      ST.huntAttempt = startKey;
    }
    try { if (typeof bgmPlayer !== 'undefined' && bgmPlayer) bgmPlayer.pause(); window.HonVietAudio?.stopMusic?.(); } catch {}
    runBattle?.('__hunt', () => {
      huntSettle();
      if (typeof ST === 'object') ST.mode = null;
      navTo?.('hunt');
    });
    return result;
  }

  function openGearReveal(uid) {
    const itemOf = id => (P.inventory || []).find(item => item.uid === id);
    const item = itemOf(uid);
    if (!item || item.from !== 'boss' || ST?.screen !== 'hunt') return;
    const api = window.HonVietAccountGear?.heroDetailGear;
    const slots = (api?.slots || []).filter(slot => slot.kind === item.slot);
    const legendary = item.rar === 'ssr';
    const rare = legendary || item.rar === 'ss';
    let slotId = (slots.find(slot => P.gear?.[slot.id] == null) || slots[0])?.id;
    let compared = false;
    let displayedUid;
    const focusFrom = document.activeElement;
    document.querySelector('.hvh-loot')?.close();
    const cue = new AbortController();
    const node = (tag, className, copy) => {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (copy != null) el.textContent = copy;
      return el;
    };
    const createButton = (copy, onClick, className = '') => {
      const button = node('button', className, copy);
      button.type = 'button';
      button.addEventListener('click', onClick);
      return button;
    };
    const dialog = node('dialog', 'hvh-loot' + (legendary ? ' is-legendary' : rare ? ' is-epic' : ''));
    dialog.dataset.rarity = item.rar;
    dialog.setAttribute('aria-labelledby', 'hvhLootTitle');
    const title = node('h2', '', 'Chiến lợi phẩm Săn Boss');
    title.id = 'hvhLootTitle';
    const content = node('div', 'hvh-loot-content');
    const close = createButton('Để sau', () => dialog.close(), 'hvh-loot-alt');
    dialog.append(node('p', 'hvh-loot-kicker', 'ĐÃ CẤT VÀO TÚI ĐỒ'), title, content);
    dialog.addEventListener('close', () => {
      cue.abort();
      dialog.remove();
      if (focusFrom?.isConnected && focusFrom !== document.body) focusFrom.focus({ preventScroll: true });
    }, { once: true });

    const stat = gear => (typeof hvShownItemStat === 'function' ? hvShownItemStat(gear) : itemStat(gear));
    const statLabel = DATA?.items?.statName?.[item.slot] || 'Chỉ số chính';
    const gearCard = (caption, gear) => {
      const card = node('section', 'hvh-loot-card');
      card.append(node('small', '', caption));
      if (!gear) { card.append(node('p', '', 'Ô trống')); return card; }
      const art = api?.art?.(slotId, gear) || window.honVietEquipmentAssetFor?.(gear);
      if (art) { const img = node('img'); img.src = art; img.alt = ''; card.append(img); }
      card.append(
        node('strong', '', itemName(gear)),
        node('span', 'hvh-loot-rarity', String(gear.rar || '').toUpperCase() + ' · +' + (gear.lvl || 0)),
        node('span', '', statLabel + ' +' + fmt(stat(gear)))
      );
      if (typeof hvAffixLinesHtml === 'function') {
        const affixes = node('div', 'hvh-loot-affixes');
        affixes.innerHTML = hvAffixLinesHtml(gear);
        if (affixes.textContent.trim()) card.append(affixes);
      }
      return card;
    };
    function draw(message) {
      content.replaceChildren();
      const owned = itemOf(uid);
      const equippedUid = P.gear?.[slotId] ?? null;
      const current = itemOf(equippedUid);
      const cards = node('div', 'hvh-loot-cards');
      if (compared) cards.append(gearCard('Đang mặc', current));
      cards.append(gearCard('Món vừa nhận', item));
      content.append(cards);
      const notice = node('p', 'hvh-loot-note', message || '');
      notice.setAttribute('role', 'status');
      const actions = node('div', 'hvh-loot-actions');
      if (compared && slots.length) {
        displayedUid = equippedUid;
        const label = node('label', 'hvh-loot-slot', 'Ô trang bị toàn đội');
        const pick = node('select');
        for (const slot of slots) {
          const occupied = itemOf(P.gear?.[slot.id]);
          const opt = node('option', '', slot.id + ' · ' + slot.name + (occupied ? ' — ' + itemName(occupied) : ' — Ô trống'));
          opt.value = slot.id;
          pick.append(opt);
        }
        pick.value = slotId;
        pick.addEventListener('change', () => { slotId = pick.value; draw(); content.querySelector('select')?.focus(); });
        label.append(pick);
        content.insertBefore(label, cards);
        const diff = (Number(stat(item)) || 0) - (Number(current && stat(current)) || 0);
        if (!message) notice.textContent = equippedUid === uid ? 'Đang trang bị ở ô này.'
          : 'Chỉ số chính: ' + (diff > 0 ? '+' : '') + fmt(diff) + ' ' + statLabel
          + (current ? ' · Món đang mặc sẽ về Túi Đồ.' : '');
        if (owned && equippedUid !== uid) {
          actions.append(createButton(current ? 'Thay ở ô ' + slotId : 'Trang bị vào ô ' + slotId, () => {
            if ((P.gear?.[slotId] ?? null) !== displayedUid) return draw('Ô đã thay đổi. So sánh lại trước khi trang bị.');
            const outcome = api.change(slotId, uid, 'equip');
            if (!outcome?.ok || P.gear?.[slotId] !== uid) return draw(outcome?.message || 'Chưa lưu được trang bị. Món đồ vẫn ở Túi Đồ.');
            refreshResbar?.();
            draw('Đã trang bị vào ô ' + slotId + '.');
            close.focus();
          }, 'hvh-loot-primary'));
        }
      } else if (owned && slots.length) {
        actions.append(createButton('So sánh trang bị', () => {
          compared = true;
          draw();
          content.querySelector('select')?.focus();
        }, 'hvh-loot-primary'));
      } else if (!message) notice.textContent = 'Món đồ đã ở Túi Đồ. Chưa có ô trang bị phù hợp.';
      actions.append(close);
      content.append(notice, actions);
    }
    draw();
    document.body.append(dialog);
    if (typeof dialog.showModal !== 'function') { dialog.remove(); return; }
    dialog.showModal();
    close.focus();
    if (rare) void window.HonVietSfx?.play?.(legendary ? 'hunt-gear-reveal-ssr' : 'hunt-gear-reveal-ss', {
      group: 'ui', gain: legendary ? .68 : .55, signal: cue.signal, maxDelayMs: 480,
      accent: legendary ? { before: 110, after: 450 } : { before: 45, after: 230 }
    });
  }

  function stageGearDrop(result, day) {
    if (!result.killed || typeof rollHuntDrop !== 'function' || typeof buildDropItem !== 'function') return;
    const key = result.boss.id + ':' + day;
    const hits = Number(P.gearDay?.[key]) || 0;
    const roll = rollHuntDrop({ bossId: result.boss.id, firstOfDay: hits === 0, pity: Number(P.gearPity?.hunt) || 0, overCap: hits >= 1, rng: Math.random });
    const slots = ['weapon', 'armor', 'charm', 'boots'];
    const slot = slots[Math.floor(Math.random() * slots.length)];
    const lastUid = (P.inventory || []).reduce((uid, item) => Number.isSafeInteger(item?.uid) ? Math.max(uid, item.uid) : uid, Number(P.itemSeq) || 0);
    const item = buildDropItem({ uid: lastUid + 1, slot, rar: roll.rar, source: 'boss',
      rollAffixes: typeof rollAffixes === 'function' ? rollAffixes : null });
    if (item) result.gearDrop = { item, key, hits: hits + 1, pity: roll.pity };
  }

  function honVietSettle(snap) {
    const shot = snap || battleSnapshot();
    if (!shot) return { ok: false, code: 'MISSING_SNAPSHOT' };
    const day = dayNow();
    const attempt = typeof ST === 'object' ? ST.huntAttempt : null;
    const key = attempt ? 'hunt.settle:' + attempt : 'hunt.settle:' + day + ':' + (shot.dmg || 0);
    const previous = typeof hvReceiptForCommand === 'function' ? hvReceiptForCommand(key) : null;
    if (previous) return previous;
    const result = prepareHuntSettle(P, {
      day,
      dmg: shot.dmg,
      killed: shot.killed,
      addsDown: shot.addsDown,
      hpMax: shot.hpMax,
      chapters: P.clearedChapters
    });
    if (!result.ok) return result;
    stageGearDrop(result, day);
    const tx = commitHunt(result, key, 'hunt.settle');
    if (!tx.ok) return { ...tx, code: tx.code || 'SETTLEMENT_FAILED' };
    if (tx.duplicate) return tx;
    deliver(result);
    refreshResbar?.();
    // Only reveal an item identified by the successful settlement receipt.
    const uid = tx.receipt?.result?.gearUid;
    const item = Number.isSafeInteger(uid) && (P.inventory || []).find(x => x.uid === uid);
    if (item) {
      const rarity = String(item.rar).toLowerCase();
      if (rarity === 'ss' || rarity === 'ssr') {
        window.HV_MARQUEE?.announce('boss_drop', { item: itemName(item), boss: result.boss.name, rarity: rarity === 'ssr' ? 'legend' : 'epic' });
      }
      requestAnimationFrame(() => openGearReveal(uid));
    }
    return { ...result, gearDrop: item || null, receipt: tx.receipt, duplicate: false };
  }

  // Trạng thái sheet phải sống ngoài lần render: renderLacquer() bị gọi lại
  // (refreshStamina, chọn khế, đổi ngày...) nên nếu để trong closure thì sheet tự đóng.
  let hvhSheetOpen = false;

  function renderLacquer() {
    if (typeof document === 'undefined' || !document.body) return;
    // Lớp hunt-3d-runtime hoist #hvHuntRoot lên <body>. Vì mỗi lần render tạo root
    // mới trong #huntBody nên bản cũ bị bỏ lại trên body -> mỗi thao tác +1 bản sao.
    // Dọn sạch trước khi vẽ; lớp 3d sẽ hoist bản mới lên.
    document.querySelectorAll('#hvHuntRoot').forEach(el => el.remove());
    const screen = document.getElementById('huntScreen');
    const body = document.getElementById('huntBody');
    if (!body) return;
    screen?.classList.add('hv-hunt-live');
    adoptDay();
    const day = dayNow();
    const bz = todayBoss(day);
    const hunt = P.hunt || emptyHunt();
    const attempts = hunt.attempts ?? HUNT_ATTEMPTS_PER_DAY;
    const perDay = HUNT_ATTEMPTS_PER_DAY;
    const locked = attempts < perDay;
    const marks = huntMarkCount(hunt, bz.id);
    const best = Number((hunt.best && hunt.best[bz.id]) || 0);
    const hp = huntBossHp(P.clearedChapters);
    const dropName = heroName(bz.drop);
    const KH_NAMES = { break_core: 'Phá Lõi', clean_field: 'Quét Tinh', finisher: 'Đoạt Mệnh' };
    const contracts = HUNT_CONTRACT_IDS.map((id, i) => {
      const c = HUNT_CONTRACTS[id];
      const on = hunt.contract === id;
      const block = locked && !on;
      const shortKhe = KH_NAMES[id] || c.name;
      return `<button type="button" class="hvh-khe-btn hvh-k${i + 1}${on ? ' is-on' : ''}" data-hunt-contract="${id}" ${block ? 'disabled' : ''} aria-pressed="${on ? 'true' : 'false'}">
        <b>${shortKhe}</b>
        <small>+${c.marks} ấn</small>
        <em>${on ? 'Đang chọn' : 'Chọn khế'}</em>
      </button>`;
    }).join('');
    const contractsFull = HUNT_CONTRACT_IDS.map(id => {
      const c = HUNT_CONTRACTS[id];
      const on = hunt.contract === id;
      const block = locked && !on;
      return `<article class="hv-hunt-card${on ? ' is-on' : ''}">
        <b>${c.name} · +${c.marks} ấn</b>
        <small>${c.desc}</small>
        <span>${c.reward}</span>
        <button type="button" data-hunt-contract="${id}" ${block ? 'disabled' : ''}>${on ? 'Đang chọn khế này' : 'Chọn khế này'}</button>
      </article>`;
    }).join('');
    const miles = HUNT_MARK_KEYS.map(k => {
      const r = HUNT_MARK_MILESTONES[k];
      const on = marks >= k;
      return `<span class="hvh-mile${on ? ' is-on' : ''}" data-hunt-mile="${k}"><em>${k} ấn</em> ${r.label}${on ? ' · đã đạt' : ''}</span>`;
    }).join('');
    const canGo = attempts > 0 && !!hunt.contract;
    // Mẫu 3 (owner chốt 09/11): nút, khung, icon VẼ SẴN trong ảnh gpt_image
    // (assets/ui/hunt/hunt-full.webp, 941x1672). Ở đây chỉ đặt chữ + vùng bấm
    // trong suốt lên đúng toạ độ đo trên ảnh — giống Hành Tẩu.
    body.innerHTML = `
      <div id="hvHuntRoot" data-testid="hv-hunt" data-hunt-boss-id="${bz.id}">
        <div class="hvh-bg" aria-hidden="true"></div>
        <div class="hvh-stage">
          <button type="button" class="hvh-back" data-hunt-back aria-label="Về Thành Chính"></button>
          <span class="hvh-plaque">Săn Boss</span>
          <span class="hvh-chip-gold"><b data-hunt-gold>${fmt(P.gold)}</b></span>

          <section class="hvh-boss">
            <div class="hvh-bossname" data-hunt-boss>${bz.name}</div>
            <div class="hvh-kicker"><span data-hunt-title>Sổ Săn Đêm</span> · ${perDay} lượt/ngày</div>
          </section>

          <div class="hvh-stat hvh-s1"><span>Kỷ lục</span><b data-hunt-best>${fmt((globalThis.hvShownStat?.(best) ?? best))}</b></div>
          <div class="hvh-stat hvh-s2"><span>Săn Ấn</span><b data-hunt-marks>${fmt(marks)}</b></div>
          <div class="hvh-stat hvh-s3"><span>Lượt săn</span><b data-hunt-attempts>${attempts}/${perDay}</b></div>

          <div class="hvh-khe" data-hunt-contracts>${contracts}</div>

          <button type="button" class="hvh-info" data-hunt-open-sheet aria-label="Sổ: khế săn và mốc ấn"></button>
          <button type="button" class="hvh-go" data-hunt-go ${canGo ? '' : 'disabled'}>
            <span>${canGo ? 'Vào săn · ' + cost() + ' nộ' : 'Chọn khế để săn'}</span>
          </button>
        </div>

        <div class="hvh-sheet" data-hunt-sheet${hvhSheetOpen ? '' : ' hidden'}>
          <div class="hvh-sheet-panel">
            <button type="button" class="hvh-sheet-x" data-hunt-sheet-x aria-label="Đóng"></button>
            <h2>Khế săn &amp; mốc ấn</h2>
            <p class="hvh-desc">${bz.desc}<br>
              Máu <b data-hunt-hp>${fmt((globalThis.hvShownStat?.(hp) ?? hp))}</b> · giới hạn ${HUNT_TURN_LIMIT} lượt — gây bao nhiêu tính bấy nhiêu.<br>
              Vàng theo sát thương · mỗi 6000 ST = 1 mảnh <b>${dropName}</b> · hạ gục +40 ngọc.
              ${hunt.contractDone ? '<br><b>Khế hôm nay đã xong.</b>' : ''}
            </p>
            <span class="hvh-sub">Mốc săn ấn</span>
            <div class="hvh-miles" data-hunt-miles>${miles}</div>
            <span class="hvh-sub">Khế săn</span>
            <div class="hvh-khe-full">${contractsFull}</div>
          </div>
        </div>
      </div>`;
    const root = body.querySelector('#hvHuntRoot');
    const sheet = root?.querySelector('[data-hunt-sheet]');
    const setSheet = open => { hvhSheetOpen = !!open; if (sheet) sheet.hidden = !hvhSheetOpen; };
    body.querySelector('[data-hunt-back]')?.addEventListener('click', () => navTo?.('hub'));
    body.querySelector('[data-hunt-open-sheet]')?.addEventListener('click', () => setSheet(true));
    body.querySelector('[data-hunt-sheet-x]')?.addEventListener('click', () => setSheet(false));
    sheet?.addEventListener('click', ev => { if (ev.target === sheet) setSheet(false); });
    body.querySelectorAll('[data-hunt-contract]').forEach(btn => {
      btn.addEventListener('click', () => {
        honVietSelect(btn.dataset.huntContract);
        setSheet(false);
        // Phải gọi renderHunt() (không phải renderLacquer) để lớp hunt-3d hoist root
        // lên <body>; gọi thẳng renderLacquer sẽ để root nằm trong #huntBody cao 0px.
        renderHunt();
      });
    });
    body.querySelector('[data-hunt-go]')?.addEventListener('click', () => honVietStart());
  }

  const baseMake = typeof makeCombatant === 'function' ? makeCombatant : null;
  if (baseMake) {
    makeCombatant = function honVietMakeCombatant(def, side, isHero) {
      const unit = baseMake(def, side, isHero);
      if (def && def.huntForm) {
        unit.huntForm = def.huntForm;
        unit.huntScale = Number(def.huntScale) || 1;
      }
      if (def && Number.isInteger(def.slot)) unit.slot = def.slot;
      return unit;
    };
  }

  const baseEnsure = typeof ensureHunt === 'function' ? ensureHunt : null;
  ensureHunt = function honVietEnsureHunt() {
    adoptDay();
    if (!P.hunt && baseEnsure) return baseEnsure();
  };

  const baseRender = typeof renderHunt === 'function' ? renderHunt : null;
  renderHunt = function honVietRenderHunt() {
    if (typeof refreshStamina === 'function') refreshStamina();
    renderLacquer();
    if (!document.getElementById('hvHuntRoot') && baseRender) baseRender();
  };

  const baseSelect = typeof selectHuntContract === 'function' ? selectHuntContract : null;
  selectHuntContract = function honVietSelectHuntContract(id) {
    const result = honVietSelect(id);
    if (!result.ok && baseSelect) return baseSelect(id);
    return result;
  };

  const baseStart = typeof startHunt === 'function' ? startHunt : null;
  startHunt = function honVietStartHunt() {
    const result = honVietStart();
    if (!result.ok && result.code !== 'NO_CONTRACT' && result.code !== 'NO_ATTEMPTS' && result.code !== 'INSUFFICIENT_STAMINA' && result.code !== 'HUNT_START_NOT_SAVED' && baseStart) {
      return baseStart();
    }
    return result;
  };

  const baseSettle = typeof huntSettle === 'function' ? huntSettle : null;
  huntSettle = function honVietHuntSettle() {
    const result = honVietSettle();
    if (result?.code === 'MISSING_SNAPSHOT' && !ST?.huntAttempt && baseSettle) return baseSettle();
    return result;
  };

  window.HonVietHunt = {
    render: renderHunt,
    select: honVietSelect,
    start: honVietStart,
    settle: honVietSettle,
    applySettle(snap) {
      return honVietSettle(snap);
    }
  };
})();

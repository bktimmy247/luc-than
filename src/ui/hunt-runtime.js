(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareHuntSettle !== 'function') return;

  function commitHunt(next, commandId, source, extra) {
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    const apply = player => {
      if (next.hunt) player.hunt = next.hunt;
      if (next.gold != null) player.gold = next.gold;
      if (next.gems != null) player.gems = next.gems;
      if (next.so != null) player.so = next.so;
      if (next.stamina != null) player.stamina = next.stamina;
      if (next.shards) player.shards = next.shards;
      return extra ? extra(player) : { ok: true };
    };
    // Never bypass receipts or rollback on a persistence failure.
    if (!run) return { ok: false, code: 'TRANSACTION_UNAVAILABLE' };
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

  function recordHuntDrops(player, result) {
    // The same persisted transaction contains all economic and durable records,
    // including mailbox and journal (their existing owners' ordering/caps).
    for (const m of result.mails || []) {
      player.mail = player.mail || [];
      player.mailSeq = (Number(player.mailSeq) || 0) + 1;
      player.mail.unshift({ id: player.mailSeq, from: m.from || 'Đội Săn Boss',
        title: m.title, body: m.body, reward: { gold: m.gold || 0 },
        claimed: false, read: false, t: Date.now() });
      while (player.mail.length > 30) {
        const i = player.mail.map((mail, ix) => mail.claimed ? ix : -1).filter(ix => ix >= 0).pop();
        player.mail.splice(i >= 0 ? i : player.mail.length - 1, 1);
      }
    }
    for (const line of result.journals || []) {
      player.journal = player.journal || [];
      player.journal.unshift({ n: player.daily?.signInDay || 0, text: line, heroId: null, t: Date.now() });
      if (player.journal.length > 40) player.journal.pop();
    }
    if (result.chat) {
      player.chat = player.chat || [];
      player.chat.push({ who: '📣 Loa Phố', text: result.chat, me: false, channel: 'world', heroId: null, t: Date.now() });
      while (player.chat.length > 100) player.chat.shift();
    }
    let gearUid = null;
    if (result.killed) {
      // Failure to generate the promised item rejects the entire transaction.
      if (typeof rollHuntDrop !== 'function' || typeof buildDropItem !== 'function') {
        return { ok: false, code: 'MISSING_HUNT_DROP' };
      }
      player.gearPity = player.gearPity || {};
      player.gearDay = player.gearDay || {};
      const bossId = result.attempt.bossId;
      const key = bossId + ':' + result.attempt.day;
      const hits = Number(player.gearDay[key]) || 0;
      const roll = rollHuntDrop({ bossId, firstOfDay: hits === 0,
        pity: Number(player.gearPity.hunt) || 0, overCap: hits >= 1, rng: Math.random });
      const slot = ['weapon', 'armor', 'charm', 'boots'][Math.floor(Math.random() * 4)];
      const item = buildDropItem({ uid: (Number(player.itemSeq) || 0) + 1, slot, rar: roll.rar,
        source: 'boss', rollAffixes: typeof rollAffixes === 'function' ? rollAffixes : null });
      if (!item) return { ok: false, code: 'INVALID_HUNT_DROP' };
      player.gearPity.hunt = roll.pity;
      player.gearDay[key] = hits + 1;
      player.itemSeq = item.uid;
      player.inventory = player.inventory || [];
      player.inventory.push(item);
      gearUid = item.uid;
    }
    return { ok: true, attemptId: result.attempt.id, bossId: result.attempt.bossId,
      dmg: result.dmg, killed: result.killed, goldGain: result.goldGain, shardGain: result.shardGain, gearUid };
  }

  function deliver(result, tx) {
    (result.toasts || []).forEach(t => toast?.(t));
    if (result.toast && !(result.toasts || []).includes(result.toast)) toast?.(result.toast);
    const item = (P.inventory || []).find(it => it.uid === tx.receipt?.result?.gearUid);
    if (item && typeof itemName === 'function') {
      toast?.('🎁 Rơi trang bị: ' + itemName(item) + ' (' + String(item.rar).toUpperCase() + ')');
      try {
        const rr = String(item.rar || '').toLowerCase();
        if (rr === 'ss' || rr === 'ssr') {
          window.HV_MARQUEE?.announce('boss_drop', { item: itemName(item),
            boss: result.boss.name, rarity: rr === 'ssr' ? 'legend' : 'epic' });
        }
      } catch (_) {}
    }
  }

  // Presentation only: never issue a reward or roll. Replay of the same result
  // can recover its saved UID, but must not show a second automatic reveal.
  const shownLoot = new Set();
  function presentCommittedLoot(attemptId) {
    if (!attemptId || shownLoot.has(attemptId) || typeof ST !== 'object' || ST.screen !== 'hunt') return false;
    const tx = hvReceiptForCommand('hunt.settle:v2:' + attemptId);
    const reward = tx?.receipt?.result;
    const uid = tx?.receipt?.result?.gearUid;
    const itemOf = id => (P.inventory || []).find(it => it.uid === id);
    const item = itemOf(uid);
    if (!tx?.ok || reward?.attemptId !== attemptId || !reward.killed || !item || item.from !== 'boss') return false;
    const api = window.HonVietAccountGear?.heroDetailGear;
    const slots = (api?.slots || []).filter(slot => slot.kind === item.slot);
    const initialSlot = slots.find(slot => (P.gear?.[slot.id] ?? null) === null) || slots[0];
    let slotId = initialSlot?.id;
    let comparing = false;
    let lastEquip = null;
    const opener = document.activeElement;
    const node = (tag, cls, value) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (value !== undefined) el.textContent = value;
      return el;
    };
    const button = (label, action, cls = '') => {
      const el = node('button', cls, label);
      el.type = 'button';
      el.addEventListener('click', action);
      return el;
    };
    const dialog = node('dialog', 'hvh-loot');
    if (typeof dialog.showModal !== 'function') return false;
    dialog.dataset.rarity = item.rar;
    dialog.dataset.lootUid = String(uid);
    dialog.setAttribute('aria-labelledby', 'hvhLootTitle');
    const title = node('h2', 'hvh-loot-title', 'Chiến Lợi Phẩm');
    title.id = 'hvhLootTitle';
    const close = button('×', () => dialog.close(), 'hvh-loot-close');
    close.setAttribute('aria-label', 'Đóng chiến lợi phẩm');
    const content = node('div', 'hvh-loot-body');
    const cue = new AbortController();
    dialog.append(title, close, content);
    dialog.addEventListener('close', () => {
      cue.abort();
      dialog.remove();
      if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
    }, { once: true });

    const statName = DATA?.items?.statName?.[item.slot] || 'Chỉ số chính';
    const displayStat = gear => typeof hvShownItemStat === 'function' ? hvShownItemStat(gear) : itemStat(gear);
    const genericArt = gear => window.honVietEquipmentAssetFor?.(gear)
      || api?.art?.(slotId, gear);
    const gearName = gear => comparing ? (api?.name?.(slotId, gear) || itemName(gear)) : itemName(gear);
    const gearCard = (gear, caption) => {
      const card = node('section', 'hvh-loot-card');
      card.append(node('small', 'hvh-loot-caption', caption));
      if (!gear) {
        card.append(node('p', 'hvh-loot-empty', 'Ô còn trống'));
        return card;
      }
      const picture = comparing ? api?.art?.(slotId, gear) || genericArt(gear) : genericArt(gear);
      if (picture) {
        const frame = node('div', 'hvh-loot-art');
        const image = node('img', 'hvh-loot-item');
        image.src = picture;
        image.alt = gearName(gear);
        frame.append(image);
        frame.style.setProperty('--loot-cutout', 'url(' + JSON.stringify(picture) + ')');
        card.append(frame);
      }
      const copy = node('div', 'hvh-loot-card-copy');
      copy.append(node('strong', '', gearName(gear)), node('b', 'hvh-loot-grade', String(gear.rar).toUpperCase() + ' · +' + gear.lvl),
        node('span', 'hvh-loot-stat', statName + ' +' + fmt(displayStat(gear))));
      if (typeof hvAffixLinesHtml === 'function') {
        const affixes = node('div', 'hvh-loot-affixes');
        affixes.innerHTML = hvAffixLinesHtml(gear);
        if (affixes.textContent.trim()) copy.append(affixes);
      }
      card.append(copy);
      return card;
    };
    const left = button('Để sau', () => dialog.close(), 'hvh-loot-secondary');
    left.dataset.lootLater = '';
    const shownPower = n => typeof hvShownPower === 'function' ? hvShownPower(n) : n;
    function draw(message) {
      content.replaceChildren();
      const owned = itemOf(uid);
      const currentUid = P.gear?.[slotId] ?? null;
      const equippedHere = comparing && currentUid === uid;
      dialog.dataset.phase = equippedHere ? 'equipped' : comparing ? 'compare' : 'reveal';
      const current = itemOf(currentUid);
      const note = node('p', 'hvh-loot-note', message || 'Đã cất vào Túi đồ');
      note.setAttribute('role', 'status');
      if (comparing && slots.length) {
        const label = node('label', 'hvh-loot-slot');
        const select = node('select');
        select.setAttribute('aria-label', 'Chọn ô trang bị toàn đội');
        const selected = slots.find(slot => slot.id === slotId);
        label.append(node('span', 'hvh-loot-slot-label', selected ? 'Ô ' + selected.id + ' · ' + selected.name + ' ▾' : 'Chọn ô ▾'));
        select.dataset.lootSlot = '';
        for (const slot of slots) {
          const occupied = itemOf(P.gear?.[slot.id]);
          const opt = node('option', '', slot.id + ' · ' + slot.name + (occupied ? ' — ' + (api.name?.(slot.id, occupied) || itemName(occupied)) : ' — Ô trống'));
          opt.value = slot.id;
          select.append(opt);
        }
        select.value = slotId;
        select.addEventListener('change', () => { slotId = select.value; draw(); content.querySelector('select')?.focus(); });
        label.append(select);
        content.append(label);
      }
      const cards = node('div', 'hvh-loot-cards');
      if (comparing && !equippedHere) cards.append(gearCard(current, 'Đang mặc'));
      cards.append(gearCard(owned || item, equippedHere ? 'Đã trang bị' : 'Món vừa nhận'));
      content.append(cards);
      const actions = node('div', 'hvh-loot-actions');
      if (!comparing && owned && slots.length) {
        const compare = button('So sánh trang bị', () => { comparing = true; draw(); content.querySelector('select')?.focus(); }, 'hvh-loot-primary');
        compare.dataset.lootCompare = '';
        actions.append(compare);
      } else if (comparing && owned && slots.length) {
        const preview = api.preview(slotId, uid);
        if (preview?.ok) {
          const powerPreview = equippedHere && lastEquip?.slotId === slotId ? lastEquip.preview : preview;
          const before = shownPower(powerPreview.before.power), after = shownPower(powerPreview.after.power);
          const diff = after - before;
          const power = node('section', 'hvh-loot-power');
          power.dataset.lootBefore = String(before);
          power.dataset.lootAfter = String(after);
          power.append(node('small', '', equippedHere ? 'Lực chiến đội sau trang bị' : 'Lực chiến đội dự kiến'), node('strong', '', fmt(before) + ' → ' + fmt(after)));
          const change = node('b', diff < 0 ? 'is-down' : 'is-up', (diff > 0 ? '+' : '') + fmt(diff));
          power.append(change);
          const stats = node('div', 'hvh-loot-deltas');
          for (const [key, text] of [['hp','HP'],['atk','Công'],['def','Thủ'],['spd','Tốc']]) {
            const stat = v => key === 'spd' || typeof hvShownStat !== 'function' ? v : hvShownStat(v);
            const old = stat(powerPreview.before.bonus[key]), next = stat(powerPreview.after.bonus[key]);
            const delta = next-old;
            stats.append(node('span', delta < 0 ? 'is-down' : '', text + ' ' + (delta > 0 ? '+' : '') + fmt(delta)));
          }
          power.append(stats);
          content.append(power);
          if (currentUid === uid) {
            if (!message) note.textContent = 'Đang trang bị · chỉ số đã áp dụng toàn đội';
            const enhance = button('Cường hóa món này', () => {
              if (P.gear?.[slotId] !== uid) return draw('Ô đã thay đổi. Hãy so sánh lại.');
              dialog.close();
              api.openEnhance(slotId, uid);
            }, 'hvh-loot-primary');
            enhance.dataset.lootEnhance = '';
            actions.append(enhance);
          } else {
            if (!message) note.textContent = current ? 'Món cũ vẫn được giữ trong Túi đồ.' : 'Trang bị sẽ buff cho toàn đội.';
            const revision = P.revision;
            const equip = button('Trang bị', () => {
              if (P.revision !== revision || (P.gear?.[slotId] ?? null) !== currentUid) return draw('Dữ liệu đã thay đổi. Anh xem lại chỉ số trước khi trang bị.');
              const result = api.change(slotId, uid, 'equip');
              if (!result?.ok || P.gear?.[slotId] !== uid) return draw(result?.message || 'Chưa lưu được. Món đồ vẫn ở Túi đồ.');
              lastEquip = { slotId, preview: { before: preview.before, after: { ...preview.after, power: teamPower() } } };
              refreshResbar?.();
              draw('Đã trang bị cho toàn đội');
            }, 'hvh-loot-primary');
            equip.dataset.lootEquip = '';
            equip.setAttribute('aria-label', current ? 'Thay trang bị ở ô ' + slotId : 'Trang bị vào ô ' + slotId);
            actions.append(equip);
          }
        } else note.textContent = preview?.message || 'Món đồ hiện không thể gắn vào ô này.';
      }
      if (!actions.querySelector('.hvh-loot-primary')) {
        const unavailable = button('Chưa thể trang bị', () => {}, 'hvh-loot-primary');
        unavailable.disabled = true;
        actions.append(unavailable);
      }
      actions.append(left);
      content.append(note, actions);
    }
    draw();
    document.body.append(dialog);
    try { dialog.showModal(); } catch (_) { dialog.remove(); return false; }
    shownLoot.add(attemptId);
    left.focus({ preventScroll: true });
    if (item.rar === 'ssr' || item.rar === 'ss') {
      void window.HonVietSfx?.play?.(item.rar === 'ssr' ? 'forge-reveal' : 'select',
        { group: 'ui', signal: cue.signal, maxDelayMs: 500, gain: item.rar === 'ssr' ? .8 : .7 });
    }
    return true;
  }

  function battleSnapshot(attemptId, payload) {
    const attempt = P.hunt?.pendingAttempt;
    if (!attempt || attempt.id !== attemptId || !Array.isArray(payload?.units)) return null;
    const foes = payload.units.filter(unit => unit?.team === 'enemy');
    const boss = foes.find(unit => unit.sourceId === 'huntboss');
    if (!boss || !Number.isFinite(boss.hp) || !Number.isFinite(boss.statScale) || boss.statScale < 1) return null;
    // Retain the base-scale damage formula, even if an authored effect changes
    // the current unit's max HP. The accepted attempt captured initial HP.
    const hp = Math.min(attempt.hpMax, Math.max(0, Math.round(boss.hp / boss.statScale)));
    const addsDown = [3, 5].every(slot => {
      const add = foes.find(unit => String(unit.id || '').startsWith('hv-enemy-' + slot + '-'));
      return !!add && Number.isFinite(add.hp) && add.hp <= 0;
    });
    return { dmg: attempt.hpMax - hp, killed: hp <= 0, addsDown, hpMax: attempt.hpMax };
  }

  function honVietSelect(id) {
    const day = dayNow();
    const result = prepareSelectContract(P, { id, day });
    if (!result.ok) {
      toast?.(result.message);
      return result;
    }
    // A -> B -> A before the first hunt is legal, with a distinct revision
    // for each selection; a replayed receipt must not block the new choice.
    const tx = commitHunt(result, 'hunt.contract:v2:' + day + ':' + (P.revision || 0) + ':' + id, 'hunt.contract');
    if (!tx.ok) { toast?.(tx.message || 'Không thể lưu Săn Khế.'); return tx; }
    renderHunt();
    return result;
  }

  function honVietStart() {
    if (window.HonVietMetaBridge?.isActive?.()) return { ok: false, code: 'HUNT_IN_PROGRESS' };
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareHuntStart(P, {
      day: dayNow(), stamina: P.stamina, chapters: P.clearedChapters
    });
    if (!result.ok) {
      toast?.(result.message);
      return result;
    }
    const tx = commitHunt(result, 'hunt.start:v2:' + result.attempt.id, 'hunt.start');
    if (!tx.ok || tx.duplicate) {
      toast?.(tx.message || 'Không thể bắt đầu lượt săn.'); return tx;
    }
    questProgress?.('hunt', 1);
    refreshResbar?.();
    if (typeof DATA === 'object') DATA.encounters.__hunt = result.encounter;
    if (typeof ST === 'object') {
      ST.mode = 'hunt';
      ST.huntTurns = 0;
    }
    try { if (typeof bgmPlayer !== 'undefined' && bgmPlayer) bgmPlayer.pause(); window.HonVietAudio?.stopMusic?.(); } catch {}
    // The real battle bridge settles before releasing its lease on both iframe
    // and same-tab return. The end callback only restores the hall.
    runBattle?.('__hunt', () => {
      if (typeof ST === 'object') ST.mode = null;
      navTo?.('hunt');
    });
    return result;
  }

  function honVietSettle(snap, attemptId) {
    if (typeof attemptId !== 'string' || !attemptId) return { ok: false, code: 'MISSING_ATTEMPT' };
    const commandId = 'hunt.settle:v2:' + attemptId;
    const existing = typeof hvReceiptForCommand === 'function' ? hvReceiptForCommand(commandId) : null;
    if (existing) return existing;
    if (!snap || !Number.isFinite(snap.dmg) || !Number.isFinite(snap.hpMax) ||
        snap.hpMax <= 0 || snap.dmg < 0 || snap.dmg > snap.hpMax) {
      return { ok: false, code: 'MISSING_SNAPSHOT' };
    }
    const pending = P.hunt?.pendingAttempt;
    if (!pending || pending.id !== attemptId || snap.hpMax !== pending.hpMax ||
        Boolean(snap.killed) !== (snap.dmg === snap.hpMax)) {
      return { ok: false, code: 'STALE_ATTEMPT' };
    }
    const result = prepareHuntSettle(P, { day: dayNow(), dmg: snap.dmg,
      killed: snap.killed, addsDown: snap.addsDown, hpMax: snap.hpMax,
      chapters: P.clearedChapters, attemptId });
    if (!result.ok) return result;
    const tx = commitHunt(result, commandId, 'hunt.settle', player => recordHuntDrops(player, result));
    if (!tx.ok || tx.duplicate) return tx;
    deliver(result, tx);
    refreshResbar?.();
    return { ...result, receipt: tx.receipt, duplicate: false };
  }

  function settleBattle(payload, attemptId) {
    if (payload?.battleId !== '__hunt' || !attemptId) return { ok: false, code: 'MISSING_ATTEMPT' };
    const existing = typeof hvReceiptForCommand === 'function' ? hvReceiptForCommand('hunt.settle:v2:' + attemptId) : null;
    if (existing) return existing;
    return honVietSettle(battleSnapshot(attemptId, payload), attemptId);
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

  // Legacy aliases must never bypass the committed transaction on failure.
  selectHuntContract = honVietSelect;
  startHunt = honVietStart;
  huntSettle = honVietSettle;

  window.HonVietHunt = {
    render: renderHunt,
    select: honVietSelect,
    start: honVietStart,
    settle: honVietSettle,
    settleBattle,
    presentCommittedLoot,
    applySettle(snap, attemptId) {
      return honVietSettle(snap, attemptId);
    }
  };
})();

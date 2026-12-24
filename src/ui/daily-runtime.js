(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareSignIn !== 'function') return;

  function commitDaily(next, commandId, source) {
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    const apply = player => {
      if (next.daily) player.daily = next.daily;
      if (next.weekly) player.weekly = next.weekly;
      if (next.guild) player.guild = next.guild;
      if (next.idle) player.idle = next.idle;
      if (next.gold != null) player.gold = next.gold;
      if (next.gems != null) player.gems = next.gems;
      if (next.so != null) player.so = next.so;
      if (next.stamina != null) player.stamina = next.stamina;
      if (next.tinh != null) player.tinh = next.tinh;
      if (next.hoat != null) player.hoat = next.hoat;
      return { ok: true };
    };
    if (!run) {
      apply(P);
      persist?.();
      return { ok: true };
    }
    const tx = run({
      commandId: commandId || (source + ':' + (P.revision || 0)),
      source,
      reason: 'daily',
      mutate: apply
    });
    if (!tx.ok) toast?.(tx.message || 'Chưa lưu được phần thưởng. Anh thử lại nhé.');
    return tx;
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function dayNow() {
    return typeof today === 'function' ? today() : (typeof dailyDayIndex === 'function' ? dailyDayIndex() : 0);
  }

  function openArgs() {
    return {
      day: dayNow(),
      weekIndex: Math.floor(dayNow() / 7),
      now: Date.now(),
      stamCap: DATA?.daily?.stamCap || DAILY_STAM_CAP,
      guildIdleMult: typeof guildIdleMult === 'function' ? guildIdleMult() : 1,
      clanIdleMult: typeof clanIdleMult === 'function' ? clanIdleMult() : 1,
      petMeoMun: typeof petActive === 'function' ? petActive('meo_mun') : false,
      petGaBaoThuc: typeof petActive === 'function' ? petActive('ga_bao_thuc') : false,
      rng: Math.random.bind(Math),
      featureUnlocks: typeof JOURNEY_UNLOCK === 'object' ? JOURNEY_UNLOCK : undefined
    };
  }

  function deliver(result) {
    (result.journals || []).forEach(line => addJournal?.(line, result.journalHeroId || null));
  }

  function hourNow() {
    return new Date().getHours();
  }

  function rewardLabel(rw) {
    return dailyRewardItems(rw).map(it => '+' + fmt(it.value) + ' ' + it.label).join(' · ');
  }

  function presentReward(title, reward, tx, major = false) {
    const items = dailyRewardItems({ ...reward, playerXp: tx?.result?.playerXp || 0 });
    if (major && typeof showRewardCeremony === 'function') {
      showRewardCeremony(title, 'Đã cộng vào tài khoản.', items, '🎁', 'Phần thưởng');
    } else {
      const detail = items.map(it => '+' + fmt(it.value) + ' ' + it.label).join(' · ');
      if (typeof showProgressBurst === 'function') showProgressBurst(title, detail);
      else toast?.(title + ': ' + detail);
    }
  }

  function adoptOpen() {
    const opened = prepareDailyOpen(P, openArgs());
    if (!opened?.ok) return false;
    if (opened.refreshed || opened.assignmentsChanged) {
      const assignmentKey = [...opened.daily.quests, ...opened.weekly.quests]
        .filter(q => q.variant).map(q => q.id).join(',');
      const key = opened.refreshed ? 'daily.reset:' + opened.day + ':' + opened.weekIndex
        : 'daily.assign:' + opened.day + ':' + opened.weekIndex + ':' + assignmentKey;
      const tx = commitDaily(opened, key, opened.refreshed ? 'daily.reset' : 'daily.assign');
      if (!tx.ok) return false;
      if (opened.refreshed && !tx.duplicate && typeof dailyFlavorMail === 'function') dailyFlavorMail();
    }
    else {
      if (opened.daily) P.daily = opened.daily;
      if (opened.weekly) P.weekly = opened.weekly;
    }
    return true;
  }

  let dreamTab = 'today';
  const DREAM_DEST = Object.freeze({
    win:['campaign','Chinh Chiến','campaign'], campaign:['campaign','Chinh Chiến','campaign'],
    train:['train','Lịch Luyện','train'], idle:['idle','Ca Trực Đêm','ca-truc'],
    level:['heroes','Tướng','viec-vat'], summon:['summon','Chiêu Mộ','viec-vat'],
    tower:['tower','Thông Thiên Tháp','tower'], shop:['shop','Hắc Thị','viec-vat'],
    arena:['arena','Đấu Trường','arena'], hunt:['hunt','Săn Boss','hunt'],
    hoadang:['festival','Lễ Hội','viec-vat'], spin:['festival','Lễ Hội','viec-vat'],
    craft:['forge','Rèn Binh','viec-vat'], guild:['guild','Bang Hội','viec-vat'],
    rogue:['expedition','Hành Tẩu','expedition']
  });
  const dreamEsc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const dreamArt = key => (['campaign','train','tower','arena','hunt','expedition'].includes(key)
    ? 'assets/daily/spokes/' : 'assets/ui/daily/tiles/') + key + '.jpg';
  const dreamRows = (quests, weekly) => (quests || []).flatMap(q => {
    const def = weekly ? weeklyQuestDefinition(P, q.id) : dailyQuestDefinition(P, q.id);
    if (!def) return [];
    const goal = Math.max(1, def.goal), progress = Math.max(0, Math.min(Number(q.progress) || 0, goal));
    return [{ q, def, goal, progress, ready: !q.claimed && progress >= goal,
      dest: Object.hasOwn(DREAM_DEST, def.type) ? DREAM_DEST[def.type] : null }];
  });
  function dreamQuestCard(row, weekly) {
    const {q, def, goal, progress, ready, dest} = row;
    const canGo = dest && (dest[0] === 'train' ? typeof openLichWheel === 'function' : dest[0] === 'idle' ||
      typeof navTo === 'function' && (typeof featLocked !== 'function' || !featLocked(dest[0])));
    const action = ready ? `<button class="hv-dream-button is-claim" type="button" ${weekly ? 'data-daily-wclaim' : 'data-daily-claim'}="${dreamEsc(q.id)}">Nhận</button>`
      : q.claimed ? '<span class="hv-dream-got">Đã nhận</span>'
      : canGo ? `<button class="hv-dream-button" type="button" data-dream-quest-go="${dreamEsc(def.type)}">Đến ${dreamEsc(dest[1])}</button>` : '';
    return `<article class="hv-dream-card" ${weekly ? 'data-daily-week' : 'data-daily-quest'}="${dreamEsc(q.id)}">
      <img src="${dreamArt(dest?.[2] || 'viec-vat')}" width="46" height="46" alt="" decoding="async">
      <div class="hv-dream-copy"><b>${dreamEsc(def.text)}</b><small>${dreamEsc(rewardLabel(def.reward))}</small>
      ${ready || q.claimed ? '' : `<div class="hv-dream-progress"><span class="hv-dream-track" role="progressbar" aria-label="${dreamEsc(def.text)}" aria-valuemin="0" aria-valuemax="${goal}" aria-valuenow="${progress}"><i style="width:${progress / goal * 100}%"></i></span><em>${progress}/${goal}</em></div>`}</div>${action}</article>`;
  }
  function dreamGroup(label, html, empty = '') {
    return `<section class="hv-dream-group"><h2><span>${label}</span></h2>${html || (empty ? `<p class="hv-dream-empty">${empty}</p>` : '')}</section>`;
  }
  function dreamMilestones(list, points, claimed, weekly) {
    return `<div class="hv-dream-miles" ${weekly ? 'data-dream-weekly-miles' : 'data-daily-miles'}>${list.map(m => {
      const got = (claimed || []).includes(m.p), ready = !got && points >= m.p;
      const reward = rewardLabel(m.reward);
      return `<button type="button" class="hv-dream-mile${ready ? ' is-ready' : ''}${got ? ' is-got' : ''}" ${weekly ? 'data-daily-weekm' : 'data-daily-act'}="${m.p}" ${ready ? '' : 'disabled'} aria-label="Mốc ${m.p} điểm · ${dreamEsc(reward)} · ${got ? 'Đã nhận' : ready ? 'Có thể nhận' : 'Chưa đạt'}"><img src="assets/ui/tower/chest-${got ? 'open' : 'closed'}.webp" alt="" width="34" height="34"><b>${m.p}${got ? ' ✓' : ''}</b><small>${ready ? 'Nhận' : dreamEsc(reward)}</small></button>`;
    }).join('')}</div>`;
  }

  function renderLacquer() {
    if (typeof refreshStamina === 'function') refreshStamina();
    const screen = document.getElementById('dailyScreen');
    const body = document.getElementById('dailyBody');
    if (!body) return;
    screen?.classList.add('hv-daily-live');
    if (!adoptOpen()) return;
    const d = P.daily || emptyDaily(), w = P.weekly || emptyWeekly(Math.floor(dayNow() / 7));
    const isWeek = dreamTab === 'week';
    const rows = dreamRows(isWeek ? w.quests : d.quests, isWeek);
    const cards = list => list.map(row => dreamQuestCard(row, isWeek)).join('');
    const acts = d.activityPoints || 0, weeks = w.points || 0;
    const actTarget = 100; // Existing journal display scale; reward milestones still use ACT_MILESTONES.
    const weekTarget = WEEKLY_MILESTONES[WEEKLY_MILESTONES.length - 1].p;
    const idleP = idlePreview(P, openArgs());
    const signed = d.signInClaimedDay === dayNow();
    const daysDone = signed ? ((Math.max(0, d.signInDay - 1) % DAILY_CALENDAR_DAYS) + 1) : d.signInDay % DAILY_CALENDAR_DAYS;
    const dayCells = Array.from({ length: DAILY_CALENDAR_DAYS }, (_, i) => {
      const day = i + 1, reward = signInReward(day);
      return `<span${day === daysDone + (signed ? 0 : 1) ? ' class="is-today"' : ''}><b>${day}${day <= daysDone ? ' ✓' : ''}</b><small>${dreamEsc(rewardLabel(reward) || reward.label)}</small></span>`;
    }).join('');
    const readyIdle = dreamTab === 'today' && idleP.gold >= 1;
    const idleCard = `<article class="hv-dream-card" id="hvDreamIdle"><img src="${dreamArt('ca-truc')}" width="52" height="52" alt=""><div class="hv-dream-copy"><b>Ca Trực Đêm</b><small>${idleP.hrs.toFixed(1)}/${DAILY_IDLE_CAP_H} giờ · ${fmt(idleP.gold)} Vàng</small></div><button type="button" class="hv-dream-button is-claim" data-daily-idle ${idleP.gold < 1 ? 'disabled' : ''}>Nhận</button></article>`;
    const napButton = (key, label, got) => `<button class="hv-dream-button" type="button" data-daily-nap="${key}" ${got || !napWindowOpen(key, hourNow()) ? 'disabled' : ''}>${label}${got ? ' ✓' : ''}</button>`;
    const journal = (P.journal || []).slice(0, 40).map(j => `<p>${dreamEsc(j.text)}</p>`).join('');
    const doing = rows.filter(r => !r.ready && !r.q.claimed);
    const work = cards(doing.slice(0, 2)) + (doing.length > 2 ? `<details class="hv-dream-done"><summary>Xem thêm ${doing.length - 2} việc</summary>${cards(doing.slice(2))}</details>` : '');
    const ready = cards(rows.filter(r => r.ready)) + (readyIdle ? idleCard : '');
    const list = dreamTab === 'journal' ? dreamGroup('Nhật ký', `<div class="hv-dream-entries" data-daily-journal>${journal || '<p>Chưa có dòng nào. Điểm danh hoặc nhận Ca Trực Đêm để ghi lại chuyến đi.</p>'}</div>`)
      : (ready ? dreamGroup('Có thể nhận', ready) : '')
        + dreamGroup('Đang làm', `<div${isWeek ? ' data-daily-weekly' : ' data-daily-quests'}>${work || '<p class="hv-dream-empty">Đã hoàn thành hết việc.</p>'}</div>`)
        + dreamGroup(isWeek ? 'Mốc Danh Vọng' : 'Mốc Sôi nổi', dreamMilestones(isWeek ? WEEKLY_MILESTONES : ACT_MILESTONES, isWeek ? weeks : acts, isWeek ? w.claimed : d.actClaimed, isWeek))
        + (isWeek ? '' : `<section class="hv-dream-utility"><button type="button" class="hv-dream-button${signed ? '' : ' is-claim'}" data-daily-sign ${signed ? 'disabled' : ''}>${signed ? 'Đã điểm danh ✓' : 'Điểm danh'}</button><details><summary>Lịch điểm danh 28 ngày</summary><div class="hv-dream-calendar" data-daily-cal>${dayCells}</div></details>${readyIdle ? '' : idleCard}<h2>Chợp Mắt · +${DAILY_NAP_GAIN}⚡</h2><div class="hv-dream-naps">${napButton('noon','Trưa 11–14h',d.napNoon)}${napButton('eve','Tối 18–21h',d.napEve)}</div></section>`)
        + (rows.some(r => r.q.claimed) ? `<details class="hv-dream-done"><summary>Đã nhận (${rows.filter(r => r.q.claimed).length})</summary>${cards(rows.filter(r => r.q.claimed))}</details>` : '');
    const previousContent = document.querySelector('#hvDailyRoot [data-dream-content]');
    const previousY = previousContent?.dataset.dreamContent === dreamTab ? previousContent.scrollTop : 0;
    body.innerHTML = `<div id="hvDailyRoot" class="hv-dream-log hv-daily-on" data-testid="hv-daily">
      <main class="hv-dream-shell">
        <header class="hv-dream-header"><button type="button" class="hv-dream-back" data-daily-back aria-label="Về Thành Chính"><span aria-hidden="true">‹</span></button><h1 data-daily-title>Nhật Ký Mơ</h1></header>
        <aside class="hv-dream-banner" aria-label="Tiến độ">
          <div class="hv-dream-chips"><span>Chuỗi <b>${fmt(d.streak || 1)} ngày</b></span><span>Sôi nổi <b>${fmt(acts)}/${actTarget}</b></span><span>Tuần <b>${fmt(weeks)}/${weekTarget}</b></span></div>
        </aside>
        <nav class="hv-dream-tabs" aria-label="Các mục Nhật Ký Mơ">${[['today','Hôm nay'],['week','Tuần'],['journal','Nhật ký']].map(([id, text]) => `<button type="button" data-dream-tab="${id}" aria-pressed="${id === dreamTab}">${text}</button>`).join('')}</nav>
        <div class="hv-dream-content" data-dream-content="${dreamTab}">${list}</div>
      </main>
    </div>`;
    const root = body.querySelector('#hvDailyRoot');
    if (previousY) {
      const current = root?.querySelector('[data-dream-content]');
      if (current) requestAnimationFrame(() => { if (current.isConnected) current.scrollTop = previousY; });
    }
    root?.addEventListener('click', event => {
      const btn = event.target?.closest?.('button');
      if (!btn || !root.contains(btn) || btn.disabled) return;
      const ds = btn.dataset;
      if (ds.dailyBack != null) { root.remove(); navTo?.('hub'); return; }
      if (ds.dreamTab) {
        if (ds.dreamTab !== dreamTab && ['today','week','journal'].includes(ds.dreamTab)) {
          dreamTab = ds.dreamTab;
          renderDaily();
          document.querySelector(`#hvDailyRoot [data-dream-tab="${dreamTab}"]`)?.focus({ preventScroll:true });
        }
        return;
      }
      if (ds.dailySign != null) return honVietSignIn();
      if (ds.dailyNap) return honVietNap(ds.dailyNap);
      if (ds.dailyIdle != null) return honVietIdle();
      if (ds.dailyClaim) return honVietQuest(ds.dailyClaim);
      if (ds.dailyAct) return honVietAct(+ds.dailyAct);
      if (ds.dailyWclaim) return honVietWeekly(ds.dailyWclaim);
      if (ds.dailyWeekm) return honVietWeekm(+ds.dailyWeekm);
      if (ds.dreamQuestGo && Object.hasOwn(DREAM_DEST, ds.dreamQuestGo)) {
        const [go] = DREAM_DEST[ds.dreamQuestGo];
        if (go === 'idle') { (root.querySelector('#hvDreamIdle') || root.querySelector('[data-daily-idle]'))?.scrollIntoView({ block:'center' }); return; }
        // The existing training action spends stamina. This is only a link to the hub.
        if (go === 'train') { navTo('hub'); openLichWheel(); return; }
        if (typeof featLocked === 'function' && featLocked(go)) return;
        if (typeof navTo === 'function') navTo(go);
      }
    });
  }

  function honVietSignIn() {
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareSignIn(P, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return null;
    }
    const reward = { ...result.rw, so: result.so - (P.so || 0), stamina: result.stamina - (P.stamina || 0) };
    const tx = commitDaily(result, 'daily.sign:' + result.n + ':' + result.daily.signInClaimedDay, 'daily.sign');
    if (tx.ok && !tx.duplicate) {
      deliver(result);
      if (typeof petBondActivity === 'function') result.petBond = petBondActivity('signin', { day: result.n });
      refreshResbar?.();
      presentReward('Điểm danh ngày ' + result.n, reward, tx, result.n % 7 === 0);
      renderDaily();
      return { n: result.n, rw: result.rw, petBond: result.petBond };
    }
    return null;
  }

  function honVietNap(which) {
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareNap(P, which, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return false;
    }
    if (commitDaily(result, 'daily.nap:' + which + ':' + dayNow(), 'daily.nap').ok) {
      toast?.('+' + DAILY_NAP_GAIN + '⚡ — chợp mắt ' + (which === 'noon' ? 'trưa' : 'tối'));
      refreshResbar?.();
      renderDaily();
      return true;
    }
    return false;
  }

  function honVietIdle() {
    const result = prepareClaimIdle(P, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return null;
    }
    const tx = commitDaily(result, 'daily.idle:' + result.idle.claimedAt, 'daily.idle');
    if (tx.ok && !tx.duplicate) {
      deliver(result);
      questProgress?.('idle', 1);
      if (typeof clanDutyProgress === 'function') clanDutyProgress('idle', 1);
      if (typeof petBondActivity === 'function') result.petBond = petBondActivity('idle', { hours: result.hrs, gold: result.goldGain });
      refreshResbar?.();
      presentReward('Đã nhận Ca Trực Đêm', { gold: result.goldGain }, tx);
      renderDaily();
      return { hrs: result.hrs, gold: result.goldGain, petBond: result.petBond };
    }
    return null;
  }

  function honVietQuest(id) {
    const result = prepareClaimQuest(P, id, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return false;
    }
    const tx = commitDaily(result, 'daily.quest:' + id + ':' + dayNow(), 'daily.quest');
    if (tx.ok && !tx.duplicate) {
      if (typeof clanAddXp === 'function') clanAddXp(result.clanXp || 5);
      refreshResbar?.();
      const rw = result.def?.reward || {};
      presentReward('Hoàn thành việc vặt', rw, tx);
      renderDaily();
      return true;
    }
    return false;
  }

  function honVietAct(p) {
    const result = prepareClaimActMilestone(P, p, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return false;
    }
    const tx = commitDaily(result, 'daily.act:' + p + ':' + dayNow(), 'daily.act');
    if (tx.ok && !tx.duplicate) {
      refreshResbar?.();
      presentReward('Mốc Sôi Nổi ' + p + ' điểm', result.reward, tx, p === 80);
      renderDaily();
      return true;
    }
    return false;
  }

  function honVietWeekly(id) {
    const result = prepareClaimWeeklyQuest(P, id, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return false;
    }
    const tx = commitDaily(result, 'daily.weekly:' + id + ':' + result.weekly.weekIndex, 'daily.weekly');
    if (tx.ok && !tx.duplicate) {
      refreshResbar?.();
      const rw = result.def?.reward || {};
      presentReward('Hoàn thành việc tuần', rw, tx);
      renderDaily();
      return true;
    }
    return false;
  }

  function honVietWeekm(p) {
    const result = prepareClaimWeeklyMilestone(P, p, openArgs());
    if (!result.ok) {
      toast?.(result.message);
      return false;
    }
    const tx = commitDaily(result, 'daily.weekm:' + p + ':' + result.weekly.weekIndex, 'daily.weekm');
    if (tx.ok && !tx.duplicate) {
      refreshResbar?.();
      presentReward('Mốc Danh Vọng ' + p + ' điểm', result.reward, tx, p === 100);
      renderDaily();
      return true;
    }
    return false;
  }

  checkDailyReset = function honVietCheckDailyReset() {
    if (typeof petNormalize === 'function') petNormalize(P);
    return adoptOpen();
  };

  const baseRender = typeof renderDaily === 'function' ? renderDaily : null;
  renderDaily = function honVietRenderDaily() {
    if (typeof refreshStamina === 'function') refreshStamina();
    renderLacquer();
    if (!document.getElementById('hvDailyRoot') && baseRender) baseRender();
  };

  claimSignIn = function honVietClaimSignIn() {
    return honVietSignIn();
  };

  nap = function honVietNapWrap(which) {
    return honVietNap(which);
  };

  const baseIdlePending = typeof idlePending === 'function' ? idlePending : null;
  idlePending = function honVietIdlePending() {
    if (typeof idlePreview === 'function') return idlePreview(P, openArgs());
    return baseIdlePending ? baseIdlePending() : { hrs: 0, gold: 0 };
  };

  claimIdle = function honVietClaimIdle() {
    return honVietIdle();
  };

  claimQuest = function honVietClaimQuest(id) {
    return honVietQuest(id);
  };

  claimActMilestone = function honVietClaimAct(p) {
    return honVietAct(p);
  };

  claimWeeklyQuest = function honVietClaimWeekly(id) {
    return honVietWeekly(id);
  };

  claimWeeklyMilestone = function honVietClaimWeekm(p) {
    return honVietWeekm(p);
  };

  window.HonVietDailyQuests = Object.freeze({ daily: dailyQuestDefinition, weekly: weeklyQuestDefinition });
  // Initialize assignments before the first activity can increment counters.
  adoptOpen();

  window.HonVietDaily = {
    render: renderDaily,
    sign: honVietSignIn,
    nap: honVietNap,
    idle: honVietIdle,
    quest: honVietQuest,
    openLich: openLichWheel,
    closeLich: hideLichWheel
  };

  function spokeIcon(spoke) {
    return spoke.go ? 'assets/daily/san-dinh/' + spoke.key + '.webp' : 'assets/daily/spokes/' + spoke.key + '.jpg';
  }

  function clearedN() {
    return Array.isArray(P?.clearedChapters) ? P.clearedChapters.length : 0;
  }

  function fillLichChips(root) {
    const gold = root.querySelector('[data-lich-gold]');
    const gems = root.querySelector('[data-lich-gems]');
    const stam = root.querySelector('[data-lich-stam]');
    if (gold) gold.textContent = '🪙 ' + fmt(P.gold);
    if (gems) gems.textContent = '💎 ' + fmt(P.gems);
    if (stam) stam.textContent = '⚡ ' + fmt(P.stamina);
  }

  function paintLichHall() {
    const root = document.getElementById('hvLichRoot');
    if (!root || typeof LICH_LUYEN_SPOKES === 'undefined') return;
    const n = clearedN(), groups = { open: [], locked: [], soon: [] };
    LICH_LUYEN_SPOKES.forEach(spoke => {
      const locked = lichSpokeLocked(spoke, n);
      const group = !spoke.go ? 'soon' : locked ? 'locked' : 'open';
      const gate = group === 'locked' ? 'Vượt Chương ' + spoke.ch : '';
      const label = group === 'open' ? spoke.label + ' ' + spoke.sub : spoke.label;
      const gateId = 'hvLichGate-' + spoke.key;
      groups[group].push('<button type="button" class="hv-lich-card" data-lich-spoke="' + spoke.key + '" data-lich-status="' + group + '"'
        + (gate ? ' aria-describedby="' + gateId + '"' : '') + '>'
        + '<img class="hv-lich-art" src="' + spokeIcon(spoke) + '" alt=""' + (group === 'soon' ? ' loading="lazy"' : '') + '>'
        + '<span class="hv-lich-copy"><b>' + label + '</b>'
        + (gate ? '<small id="' + gateId + '">' + gate + '</small>' : '') + '</span>'
        + (locked ? '<i class="hv-lich-lock" aria-hidden="true"></i>' : '<i class="hv-lich-arrow" aria-hidden="true">›</i>') + '</button>');
    });
    Object.entries(groups).forEach(([group, cards]) => { root.querySelector('[data-lich-' + group + ']').innerHTML = cards.join(''); });
    root.querySelector('[data-lich-locked-section]').hidden = !groups.locked.length;
    fillLichChips(root);
  }

  function ensureLichRoot() {
    let root = document.getElementById('hvLichRoot');
    if (root) return root;
    root = document.createElement('div');
    root.id = 'hvLichRoot';
    root.hidden = true;
    root.innerHTML = '<section class="hv-lich-screen" data-testid="hv-lich" aria-labelledby="hvLichTitle">'
      + '<header class="hv-lich-top">'
      + '<button type="button" class="hv-lich-back" data-lich-back aria-label="Về Thành Chính">‹</button>'
      + '<h1 id="hvLichTitle">Lịch Luyện</h1>'
      + '<div class="hv-lich-chips" aria-label="Tài nguyên">'
      + '<span class="hv-lich-chip" data-lich-gold></span>'
      + '<span class="hv-lich-chip" data-lich-gems></span>'
      + '<span class="hv-lich-chip" data-lich-stam></span></div></header>'
      + '<div class="hv-lich-stage">'
      + '<section class="hv-lich-section" aria-labelledby="hvLichOpen"><h2 id="hvLichOpen"><span>Chơi ngay</span></h2>'
      + '<div class="hv-lich-open-list" data-lich-open></div></section>'
      + '<section class="hv-lich-section" data-lich-locked-section aria-labelledby="hvLichLocked"><h2 id="hvLichLocked"><span>Chưa mở khóa</span></h2>'
      + '<div class="hv-lich-mini-grid" data-lich-locked></div></section>'
      + '<details class="hv-lich-soon"><summary>Sắp ra mắt <i aria-hidden="true">⌄</i></summary>'
      + '<div class="hv-lich-mini-grid" data-lich-soon></div></details>'
      + '</div></section>';
    document.body.appendChild(root);
    root.addEventListener('click', event => {
      if (event.target.closest('[data-lich-back]')) {
        hideLichWheel();
        return;
      }
      const spoke = event.target.closest('[data-lich-spoke]');
      if (spoke) enterLichSpoke(spoke.dataset.lichSpoke);
    });
    return root;
  }

  function markDockDaily(on) {
    document.querySelectorAll('#hubScreen .art-dock [data-art-go]').forEach(el => {
      el.classList.toggle('active', on ? el.dataset.artGo === 'daily' : el.dataset.artGo === 'hub');
    });
  }

  function openLichWheel() {
    const root = ensureLichRoot();
    if (typeof refreshStamina === 'function') refreshStamina();
    paintLichHall();
    root.hidden = false;
    root.scrollTop = 0;
    root.querySelector('.hv-lich-soon').open = false;
    root.classList.add('is-open');
    document.body.classList.add('hv-lich-open');
    markDockDaily(true);
  }

  function hideLichWheel() {
    const root = document.getElementById('hvLichRoot');
    if (!root) return;
    root.hidden = true;
    root.classList.remove('is-open');
    document.body.classList.remove('hv-lich-open');
    markDockDaily(false);
  }

  function enterLichSpoke(key) {
    const result = typeof prepareLichEnter === 'function'
      ? prepareLichEnter(P, key)
      : { ok: false, message: 'Chưa mở cổng ải.' };
    if (!result.ok) {
      toast?.(result.message);
      return;
    }
    hideLichWheel();
    if (result.go === 'train') {
      if (typeof startTraining === 'function') startTraining();
      else toast?.('Giáo Trường Luyện Tâm.');
      return;
    }
    navTo?.(result.go);
  }

  document.addEventListener('click', event => {
    const dockDaily = event.target.closest('#hubScreen .art-dock [data-art-go="daily"]');
    if (dockDaily) {
      event.preventDefault();
      event.stopImmediatePropagation();
      openLichWheel();
      return;
    }
    const dockHub = event.target.closest('#hubScreen .art-dock [data-art-go="hub"]');
    if (dockHub) hideLichWheel();
  }, true);

  const baseNav = typeof navTo === 'function' ? navTo : null;
  if (baseNav) {
    navTo = function honVietLichNav(name) {
      hideLichWheel();
      // Cloud login may replace P after script initialization; route entry also
      // catches day/week rollover before the next activity can make progress.
      if (!adoptOpen()) return;
      return baseNav(name);
    };
  }
})();

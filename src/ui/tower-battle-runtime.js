(() => {
  if (typeof document === 'undefined' || typeof startTower !== 'function') return;
  if (typeof buildTowerNpcTeam !== 'function') return;
  if (window.HonVietTowerBattle) return;

  function ssrPool() {
    return typeof poolOf === 'function' ? poolOf('ssr') : [];
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function currentPower() {
    return typeof teamPower === 'function' ? Number(teamPower()) || 0 : 0;
  }

  function currentGate() {
    if (typeof towerPowerGate !== 'function') {
      const power = currentPower();
      return { power, required: power, effective: power, days: 0, pass: true, missing: 0 };
    }
    return towerPowerGate(P, { teamPower: currentPower(), now: Date.now() });
  }

  function rewardLine(clear) {
    const bits = ['+🪙' + clear.goldGain];
    if (clear.gemsGain) bits.push('+💎' + clear.gemsGain);
    if (clear.shardsGain && clear.shardHero) {
      const name = DATA?.heroes?.[clear.shardHero]?.name || clear.shardHero;
      bits.push('+' + clear.shardsGain + ' mảnh ' + name);
    }
    if (clear.trial) {
      bits.push(clear.trialOk
        ? (clear.trial.name + ' +' + clear.trial.sigils + ' Tháp Ấn')
        : (clear.trial.name + ' chưa đạt'));
    }
    return 'Vượt tầng ' + clear.floorCleared + ': ' + bits.join(' · ');
  }

  function hasUnsettledResult(context) {
    try {
      const lease = JSON.parse(sessionStorage.getItem('hvBattleHostLease') || 'null');
      const event = JSON.parse(sessionStorage.getItem('hvBattleHostEvent') || 'null');
      return Boolean(context && lease?.mode === 'tower' && lease.battleId === '__tower' &&
        lease.sessionId && sameTowerBattleContext(lease.towerContext, context) &&
        event?.source === 'hon-viet-battle' && event.type === 'battle-result' &&
        event.payload?.sessionId === lease.sessionId && event.payload?.battleId === '__tower');
    } catch (_) { return false; }
  }

  function battleContext() {
    const context = normalizeTowerBattleContext(ST?.towerContext);
    return towerBattleContextMatches(P, context) ? context : null;
  }

  function reportFromPayload(payload, context, masteryGain = []) {
    if (!normalizeTowerBattleContext(context) || !payload || payload.battleId !== '__tower' || !payload.sessionId ||
        typeof payload.win !== 'boolean' || !Array.isArray(payload.units)) return null;
    const units = payload.units.filter(u => u && u.team === 'player');
    if (!units.length || units.some(u => !Number.isFinite(Number(u.hp)))) return null;
    const alive = units.filter(u => Number(u.hp) > 0);
    return {
      at: Date.now(), battleId: '__tower', mode: 'tower', sessionId: payload.sessionId,
      towerFloor: context.floor, towerTrial: context.trialId, towerAttemptSeq: context.attemptSeq,
      win: payload.win, round: Number(payload.round) || 0, actions: Number(payload.actionCount) || 0,
      playerAlive: alive.length, playerTotal: units.length,
      endEnergyAvg: alive.length ? Math.round(alive.reduce((n, u) => n + Math.max(0, Number(u.energy) || 0), 0) / alive.length) : 0,
      tactics: payload.tactics || {}, battleOrders: payload.battleOrders || { points: 2, used: [] },
      supportCall: payload.supportCall || null, reinforcementWaves: payload.reinforcementWaves || null,
      masteryGain, intelligence: payload.intelligence && typeof payload.intelligence === 'object' ? payload.intelligence : null
    };
  }

  // A prior receipt is only a valid replay if it already contains the exact
  // Tower settlement for this accepted attempt. Do not reconstruct old/missing
  // context from the floor visible after navigation.
  function canSettleBattle(context, payload, previous) {
    const accepted = normalizeTowerBattleContext(context);
    if (!accepted || !reportFromPayload(payload, accepted)) return false;
    if (previous) {
      const result = previous.result;
      return previous.status === 'success' && result?.battleId === '__tower' &&
        result.win === payload.win && result.tower?.win === payload.win &&
        sameTowerBattleContext(result.tower.context, accepted);
    }
    return towerBattleContextMatches(P, accepted);
  }

  // Called only within the existing host battle.settlement mutation, after its
  // normal generic reward. One persisted receipt owns tower progress, bonus,
  // milestone mail/journal, quest progress and the real participation report.
  function applyBattleSettlement(player, context, payload, masteryGain) {
    const report = reportFromPayload(payload, context, masteryGain);
    const outcome = prepareTowerBattleSettlement(player, {
      context, report, rng: Math.random.bind(Math), ssrPool: ssrPool(), now: Date.now()
    });
    if (!outcome.ok) return outcome;
    player.tower = outcome.tower;
    if (outcome.win) {
      player.gold = outcome.gold;
      player.gems = outcome.gems;
      player.shards = outcome.shards;
      if (outcome.floorCleared % 10 === 0) {
        addJournal?.('Đội leo tới tầng ' + outcome.floorCleared + ' Thông Thiên Tháp. Gió trên đó không ngủ.');
        sendMail?.('Thông Thiên Tháp', 'Tầng ' + outcome.floorCleared, 'Gió tầng ' + outcome.floorCleared + ' đã ghi tên anh.', { gems: 10 });
      }
      questProgress?.('tower', 1, false);
    }
    player.battleReports = Array.isArray(player.battleReports) ? player.battleReports : [];
    player.battleReports.unshift(report);
    player.battleReports = player.battleReports.slice(0, 20);
    return { ok: true, result: {
      context: outcome.context, win: outcome.win, floorCleared: outcome.floorCleared ?? context.floor,
      nextFloor: outcome.tower.floor, goldGain: outcome.goldGain || 0,
      gemsGain: outcome.gemsGain || 0, shardsGain: outcome.shardsGain || 0,
      shardHero: outcome.shardHero || null, trial: outcome.trial || null, trialOk: !!outcome.trialOk
    } };
  }

  function notifySettlement(result, duplicate) {
    if (!result || duplicate) return;
    if (result.win) {
      if (result.floorCleared % 10 === 0) chatSys?.('Tin tháp: đội anh chạm tầng ' + result.floorCleared + ' Thông Thiên Tháp!');
      toast?.(rewardLine(result));
    } else {
      toast?.('Chưa vượt tầng ' + result.context.floor + '. Thua không tụt tầng — nghỉ rồi leo tiếp.');
    }
  }

  function abandonBattle(context) {
    if (hasUnsettledResult(context)) return false;
    if (!towerBattleContextMatches(P, context)) return true; // stale or pre-fix lease: never alter a newer attempt
    const next = normalizeTower(P.tower);
    next.pendingBattle = null;
    const tx = hvRunCommittedTransaction({
      commandId: 'tower.abandon:' + context.entryId, source: 'tower.abandon', reason: 'tower',
      mutate: player => { player.tower = next; return { ok: true }; }
    });
    return Boolean(tx?.ok);
  }

  function returnFromBattle() {
    ST.mode = null;
    ST.towerFloor = null;
    ST.towerTrial = null;
    ST.towerContext = null;
    navTo?.('tower');
  }

  startTower = function honVietTowerBattleStart() {
    if (window.HonVietMetaBridge?.isActive?.()) return;
    if (hasUnsettledResult(normalizeTower(P.tower).pendingBattle)) {
      toast?.('Kết quả Tháp đang chờ lưu. Anh tải lại trang để nhận trước khi leo lượt mới.');
      return;
    }
    if (typeof refreshStamina === 'function') refreshStamina();
    if (typeof prepareTowerBattleEntry !== 'function' || typeof hvRunCommittedTransaction !== 'function') {
      toast?.('Tháp chưa sẵn sàng.');
      return;
    }
    const climb = prepareTowerBattleEntry(P);
    if (!climb.ok) {
      toast?.(climb.message);
      navTo?.('tower');
      return;
    }
    const gate = currentGate();
    if (!gate.pass) {
      toast?.('Dưới mức lực chiến đề xuất — vẫn vào trận. Mốc ' + fmt((globalThis.hvShownPower?.(gate.required) ?? gate.required)) + ' · đội ' + fmt((globalThis.hvShownPower?.(gate.effective) ?? gate.effective)) + '.');
    }
    const roster = typeof OFFICIAL_ROSTER_12_IDS !== 'undefined' ? OFFICIAL_ROSTER_12_IDS : TOWER_NPC_ROSTER_12;
    let six;
    try {
      six = buildTowerNpcTeam({ floor: climb.floor, rosterIds: roster, heroes: DATA.heroes });
    } catch (_) {
      toast?.('Chưa khởi tạo được đội Tháp. Chưa trừ thể lực.');
      return;
    }
    const cost = climb.spentStamina || TOWER_CLIMB_STAMINA;
    const wasFull = P.stamina >= DATA.daily.stamCap;
    const entry = hvRunCommittedTransaction({
      commandId: climb.context.entryId, source: 'tower.enter', reason: 'tower',
      cost: { stamina: cost }, balances: { stamina: P.stamina },
      mutate: player => {
        player.tower = climb.tower;
        if (wasFull) player.staminaTickAt = Date.now();
        return { ok: true, context: climb.context };
      }
    });
    if (!entry.ok || entry.duplicate) {
      toast?.('Chưa ghi nhận được lượt leo Tháp. Anh thử lại.');
      return;
    }
    refreshResbar?.();
    DATA.encounters.__tower = six;
    ST.mode = 'tower';
    ST.towerFloor = climb.context.floor;
    ST.towerTrial = climb.context.trialId;
    ST.towerContext = climb.context;
    // Settlement no longer lives in this closure. The accepted lease is
    // explicitly restored after a same-tab return; both routes use one owner.
    runBattle('__tower', returnFromBattle);
  };

  window.HonVietTowerBattle = {
    start: startTower,
    buildTeam: buildTowerNpcTeam,
    battleContext,
    canSettleBattle,
    applyBattleSettlement,
    notifySettlement,
    abandonBattle,
    returnFromBattle
  };
})();

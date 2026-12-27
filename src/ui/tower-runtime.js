(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareTowerClimb !== 'function') return;

  function commitTower(next, commandId, source) {
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    const apply = player => {
      if (next.tower) player.tower = next.tower;
      if (next.gold != null) player.gold = next.gold;
      if (next.gems != null) player.gems = next.gems;
      if (next.shards) player.shards = next.shards;
      return { ok: true };
    };
    if (!run) {
      apply(P);
      persist?.();
      return { ok: true };
    }
    return run({
      commandId: commandId || (source + ':' + (P.revision || 0)),
      source,
      reason: 'tower',
      mutate: apply
    });
  }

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

  function powerHint(gate) {
    if (gate.pass) {
      return 'Đạt mức lực chiến đề xuất. Kết quả phụ thuộc đội hình và trận đấu.';
    }
    const pct = Math.round((typeof TOWER_CATCHUP_PER_DAY === 'number' ? TOWER_CATCHUP_PER_DAY : 0.12) * 100);
    const cap = typeof TOWER_CATCHUP_MAX_DAYS === 'number' ? TOWER_CATCHUP_MAX_DAYS : 5;
    if (!gate.power) return 'Chưa đo được lực chiến đội.';
    const needDays = Math.ceil(((gate.required / gate.power) - 1) / ((typeof TOWER_CATCHUP_PER_DAY === 'number' ? TOWER_CATCHUP_PER_DAY : 0.12) || 0.12));
    if (needDays > cap) {
      return 'Dưới mức đề xuất ' + fmt((globalThis.hvShownPower?.(gate.missing) ?? gate.missing)) + '. Bù tối đa ' + cap + ' ngày (+' + (pct * cap) + '%) vẫn dưới mốc. Có thể thử trận hoặc nâng đội.';
    }
    if (!gate.days) {
      return 'Dưới mức đề xuất ' + fmt((globalThis.hvShownPower?.(gate.missing) ?? gate.missing)) + '. Vẫn có thể vào trận; nếu thua, đổi đội / Rèn / nâng sao rồi thử lại.';
    }
    return 'Dưới mức đề xuất ' + fmt((globalThis.hvShownPower?.(gate.missing) ?? gate.missing)) + '. Đã kẹt ' + gate.days + ' ngày · mức tham khảo có bù +' + (pct * gate.days) + '%. Chiến thắng vẫn tính theo trận đấu.';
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

  function failLine(gate) {
    return 'Lực chiến chưa đủ. Cần ' + fmt((globalThis.hvShownPower?.(gate.required) ?? gate.required)) + ' · đội ' + fmt((globalThis.hvShownPower?.(gate.effective) ?? gate.effective)) + (gate.days ? ' (gồm bù ' + gate.days + ' ngày)' : '') + '.';
  }

  // Owner 21/12/2026: hết ⚡ thì nút leo mờ mà không nói khi nào có lại.
  // ⚡ hồi 1 điểm mỗi DATA.daily.regenMs (5 phút), nên báo số phút tới khi đủ 1 lượt leo.
  function staminaWaitMinutes(stamina, cost) {
    const need = cost - stamina;
    if (need <= 0) return 0;
    const regen = Number(DATA?.daily?.regenMs) || 300000;
    const first = typeof staminaEtaMs === 'function' ? (staminaEtaMs() ?? regen) : regen;
    return Math.max(1, Math.ceil((first + (need - 1) * regen) / 60000));
  }

  function climbLabel(gate, floor, stamina, cost) {
    if (stamina < cost) return 'Hết ⚡ · đủ ' + cost + '⚡ sau ' + staminaWaitMinutes(stamina, cost) + ' phút';
    return (gate.pass ? 'Leo tầng' : 'Thử leo') + ' ' + floor + ' · ' + cost + '⚡';
  }

  function renderLacquer() {
    const screen = document.getElementById('towerScreen');
    const body = document.getElementById('towerBody');
    if (!body) return;
    screen?.classList.add('hv-tower-live');
    const tower = typeof normalizeTower === 'function' ? normalizeTower(P.tower) : (P.tower || { floor: 1 });
    P.tower = tower;
    const offer = typeof towerTrialOffer === 'function' ? towerTrialOffer(tower.floor) : [];
    const trials = (typeof TOWER_TRIALS === 'object' && TOWER_TRIALS) ? TOWER_TRIALS : {};
    const marks = typeof TOWER_SIGIL_MILESTONES === 'object' ? TOWER_SIGIL_MILESTONES : {};
    const stamina = Number(P.stamina || 0);
    const cost = typeof TOWER_CLIMB_STAMINA === 'number' ? TOWER_CLIMB_STAMINA : 5;
    const gate = currentGate();
    const ratio = gate.required ? Math.max(0, Math.min(1, gate.effective / gate.required)) : 1;
    body.innerHTML = `
      <div id="hvTowerRoot" data-testid="hv-tower">
        <div class="hv-tower-top">
          <button type="button" class="hv-tower-back" data-tower-back aria-label="Về Thành Chính">‹</button>
          <b data-tower-title>Thông Thiên Tháp</b>
          <div class="hv-tower-chips">
            <span class="hv-tower-chip" data-tower-gold>🪙 ${fmt(P.gold)}</span>
            <span class="hv-tower-chip" data-tower-stam>⚡ ${stamina}</span>
          </div>
        </div>
        <div class="hv-tower-hero">
          <div class="hv-tower-kicker">Thử thách vô tận</div>
          <div class="hv-tower-floor" data-tower-floor>Tầng ${tower.floor}</div>
          <div class="hv-tower-best">Kỷ lục ${tower.best || 0} · Tháp Ấn ${tower.sigils || 0}</div>
          <div class="hv-tower-power${gate.pass ? ' is-ready' : ''}" data-tower-power>
            <div class="hv-tower-power-row">
              <span>Lực chiến</span>
              <b data-tower-power-have>${fmt((globalThis.hvShownPower?.(gate.effective) ?? gate.effective))}</b>
              <span>/</span>
              <b data-tower-power-need>${fmt((globalThis.hvShownPower?.(gate.required) ?? gate.required))}</b>
            </div>
            <i class="hv-tower-power-bar"><b data-tower-power-fill style="width:${Math.round(ratio * 100)}%"></b></i>
            <small data-tower-power-hint>${powerHint(gate)}</small>
          </div>
        </div>
        <div class="hv-tower-panel">
          <p class="hv-tower-copy"${trials[tower.selectedTrial] ? ' data-trial-selected' : ''} aria-live="polite">${trials[tower.selectedTrial]?.desc || 'Lực chiến chỉ để tham khảo. Thắng trận mới qua tầng; thua không tụt tầng.'}</p>
          <div class="hv-tower-trials">
            ${offer.map(id => {
              const trial = trials[id] || { id, name: id, desc: '', goldBonus: 0, sigils: 0 };
              const on = tower.selectedTrial === id;
              const art = typeof towerArt === 'function' ? towerArt(id) : ('assets/ui/tower/seal-' + id + '.png');
              return `<button type="button" class="hv-tower-trial${on ? ' is-on' : ''}" data-tower-trial="${id}" aria-pressed="${on ? 'true' : 'false'}" aria-label="${trial.name}. ${trial.desc}">
                <img src="${art}" alt="">
                <b>${String(trial.name || '').replace(/^Ấn\s+/, '')}</b>
                <small>+${Math.round((trial.goldBonus || 0) * 100)}% vàng · +${trial.sigils || 0} Ấn</small>
              </button>`;
            }).join('')}
          </div>
          <div class="hv-tower-actions">
            <button type="button" class="hv-tower-team" data-tower-team>Đổi đội</button>
            <button type="button" class="hv-tower-climb" data-tower-climb ${stamina < cost ? 'disabled' : ''}>${climbLabel(gate, tower.floor, stamina, cost)}</button>
          </div>
          <div class="hv-tower-marks">
            <h3>Mốc Tháp Ấn</h3>
            <div class="hv-tower-marks-row">
              ${Object.entries(marks).map(([n, rw]) => {
                const mark = Number(n);
                const done = (tower.claimedSigils || []).includes(mark);
                const ready = !done && (tower.sigils || 0) >= mark;
                const label = (rw.gold ? '🪙' + rw.gold : '') + (rw.gems ? ' 💎' + rw.gems : '');
                return `<button type="button" class="hv-tower-mark${done ? ' is-done' : ready ? ' is-ready' : ''}" data-tower-mark="${mark}" ${!ready || done ? 'disabled' : ''} aria-label="Mốc ${mark} Ấn"><img class="hvt-chest" src="assets/ui/tower/chest-${ready || done ? 'open' : 'closed'}.webp" alt=""><b>${mark} Ấn</b><span>${label}</span>${done ? '<i class="hvt-got">Đã nhận</i>' : ''}</button>`;
              }).join('')}
            </div>
          </div>
        </div>
      </div>`;
    body.querySelector('[data-tower-back]')?.addEventListener('click', () => navTo('hub'));
    body.querySelector('[data-tower-team]')?.addEventListener('click', () => {
      ST.hvOpenFormation = true;
      navTo('team');
    });
    body.querySelector('[data-tower-climb]')?.addEventListener('click', () => startTower());
    body.querySelectorAll('[data-tower-trial]').forEach(btn => {
      btn.addEventListener('click', () => towerSelectTrial(btn.dataset.towerTrial));
    });
    body.querySelectorAll('[data-tower-mark]').forEach(btn => {
      btn.addEventListener('click', () => towerClaimSigilMilestone(Number(btn.dataset.towerMark)));
    });
  }

  function injectHubLandmark() {
    const host = document.querySelector('#hubScreen .art-center-links');
    if (!host || host.querySelector('[data-art-go="tower"]')) return;
    const locked = typeof featLocked === 'function' && featLocked('tower');
    const btn = document.createElement('button');
    btn.className = 'art-landmark tower' + (locked ? ' locked' : '');
    btn.dataset.artGo = 'tower';
    btn.setAttribute('aria-label', 'Tháp');
    const src = typeof towerArt === 'function' ? towerArt('hub') : 'assets/ui/tower/thap-son-143d58d7.webp';
    btn.innerHTML = `<img src="${src}" alt="" draggable="false"><span class="hv-tap-ring" aria-hidden="true"></span><span class="label">Tháp</span>`;
    btn.addEventListener('click', () => {
      if (locked) {
        const r = typeof JOURNEY_UNLOCK === 'object' ? JOURNEY_UNLOCK.tower : null;
        toast?.(`🔒 ${r?.label || 'Thông Thiên Tháp'} mở sau khi vượt ${r?.ch || 1} chương.`);
        return;
      }
      navTo('tower');
    });
    host.appendChild(btn);
  }

  const baseRenderTower = typeof renderTower === 'function' ? renderTower : null;
  renderTower = function honVietTowerRender() {
    if (typeof refreshStamina === 'function') refreshStamina();
    if (typeof towerEnsure === 'function') towerEnsure();
    P.tower = typeof normalizeTower === 'function' ? normalizeTower(P.tower) : (P.tower || { floor: 1 });
    renderLacquer();
    if (!document.getElementById('hvTowerRoot') && baseRenderTower) baseRenderTower();
  };

  const baseSelect = typeof towerSelectTrial === 'function' ? towerSelectTrial : null;
  towerSelectTrial = function honVietTowerSelect(id) {
    const current = P.tower?.selectedTrial;
    const nextId = current === id ? null : id;
    const result = prepareTowerSelectTrial(P, nextId);
    if (!result.ok) {
      if (baseSelect) return baseSelect(id);
      toast?.(result.message);
      return;
    }
    // A trial is a toggle, not a one-time floor reward. Replaying the same
    // accepted command stays idempotent; another click after a saved selection
    // gets the new durable save revision, even at the same floor.
    const commandId = 'tower.trial:' + (nextId || 'none') + ':' + result.tower.floor + ':r' + Math.max(0, Math.floor(Number(P.revision) || 0));
    if (commitTower(result, commandId, 'tower.trial').ok) {
      renderTower();
    }
  };

  // A milestone receipt is non-modal and belongs to this Tower hall render.
  // Replace (never stack) a previous notice; leaving/re-rendering the hall
  // removes it naturally. The timer removes only its own element.
  let lastTowerMilestoneError = '';
  function towerMilestoneError(message) {
    lastTowerMilestoneError = message;
    toast?.(message);
  }

  function clearTowerMilestoneNotice() {
    document.getElementById('hvTowerMilestoneNotice')?.remove();
  }

  function showTowerMilestoneNotice(reward) {
    const root = document.getElementById('hvTowerRoot');
    if (!root) return;
    clearTowerMilestoneNotice();
    const notice = document.createElement('div');
    notice.id = 'hvTowerMilestoneNotice';
    notice.className = 'hv-tower-milestone-toast';
    notice.setAttribute('role', 'status');
    notice.setAttribute('aria-live', 'polite');
    notice.setAttribute('aria-atomic', 'true');
    notice.dataset.mark = String(reward.mark);
    const title = document.createElement('div');
    title.className = 'hv-tower-milestone-title';
    const chest = document.createElement('img');
    chest.className = 'hv-tower-milestone-chest';
    chest.src = 'assets/ui/tower/chest-open.webp';
    chest.alt = '';
    const heading = document.createElement('strong');
    heading.textContent = 'Đã nhận mốc ' + reward.mark + ' Ấn';
    const seal = document.createElement('span');
    seal.className = 'hv-tower-milestone-seal';
    seal.setAttribute('aria-hidden', 'true');
    seal.textContent = '✓';
    title.append(chest, heading, seal);
    const tiles = document.createElement('div');
    tiles.className = 'hv-tower-milestone-items';
    for (const [label, amount, src] of [
      ['Vàng', reward.goldGain, 'assets/items/materials/gold.png'],
      ['Ngọc', reward.gemsGain, 'assets/ui/festival/bbr/gems.png']
    ]) {
      if (!(amount > 0)) continue;
      const tile = document.createElement('div');
      tile.className = 'hv-tower-milestone-item';
      const icon = document.createElement('img');
      icon.src = src;
      icon.alt = '';
      const value = document.createElement('b');
      value.textContent = '+' + fmt(amount) + ' ' + label;
      tile.append(icon, value);
      tiles.append(tile);
    }
    notice.append(title, tiles);
    root.append(notice);
    setTimeout(() => notice.remove(), 3600);
  }

  towerClaimSigilMilestone = function honVietTowerClaim(n) {
    clearTowerMilestoneNotice();
    const result = prepareTowerClaimMilestone(P, n);
    if (!result.ok) {
      towerMilestoneError(result.message || 'Chưa nhận được mốc.');
      return;
    }
    // Unlike legacy mutation fallback, the shared committed transaction
    // guarantees rollback on save failure. Never award or show a success
    // notice unless the new receipt has been durably saved.
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    if (!run) {
      towerMilestoneError('Chưa thể lưu thưởng Tháp. Anh thử lại.');
      return;
    }
    const commandId = 'tower.sigil:' + result.mark;
    let tx;
    try {
      tx = run({
        commandId,
        source: 'tower.sigil',
        reason: 'tower',
        mutate: player => {
          const next = prepareTowerClaimMilestone(player, result.mark);
          if (!next.ok) return next;
          player.tower = next.tower;
          player.gold = next.gold;
          player.gems = next.gems;
          return { ok: true, mark: next.mark, goldGain: next.goldGain, gemsGain: next.gemsGain };
        }
      });
    } catch (_) {}
    if (!tx?.ok) {
      towerMilestoneError('Chưa lưu được thưởng Tháp. Anh thử lại.');
      return;
    }
    if (tx.duplicate) {
      towerMilestoneError('Mốc này đã có biên nhận. Anh tải lại để kiểm tra.');
      return;
    }
    if (tx.duplicate !== false || tx.receipt?.commandId !== commandId || tx.result?.mark !== result.mark) {
      towerMilestoneError('Chưa xác nhận được phần thưởng Tháp. Anh tải lại để kiểm tra.');
      return;
    }
    const genericToast = document.getElementById('toast');
    if (lastTowerMilestoneError && genericToast?.textContent === lastTowerMilestoneError) genericToast.classList.remove('show');
    lastTowerMilestoneError = '';
    refreshResbar?.();
    renderTower();
    showTowerMilestoneNotice(tx.result);
  };

  startTower = function honVietTowerStart() {
    if (typeof refreshStamina === 'function') refreshStamina();
    const attempt = typeof prepareTowerAttempt === 'function'
      ? prepareTowerAttempt(P, {
        teamPower: currentPower(),
        now: Date.now(),
        rng: Math.random.bind(Math),
        ssrPool: ssrPool()
      })
      : prepareTowerClimb(P);
    if (!attempt.ok) {
      toast?.(attempt.message);
      navTo?.('tower');
      return;
    }
    if (typeof spendStamina === 'function') {
      if (!spendStamina(attempt.spentStamina || 5)) {
        toast?.('Không đủ Độ Tỉnh Táo ⚡');
        return;
      }
    } else {
      P.stamina = attempt.stamina;
      persist?.();
    }
    if (commitTower(attempt, attempt.passed ? ('tower.clear:' + attempt.floorCleared) : ('tower.fail:' + attempt.tower.floor), attempt.passed ? 'tower.clear' : 'tower.fail').ok) {
      refreshResbar?.();
      if (attempt.passed) {
        if (attempt.floorCleared % 10 === 0) {
          addJournal?.('Đội leo tới tầng ' + attempt.floorCleared + ' Thông Thiên Tháp. Gió trên đó không ngủ.');
          sendMail?.('Thông Thiên Tháp', 'Tầng ' + attempt.floorCleared, 'Gió tầng ' + attempt.floorCleared + ' đã ghi tên anh.', { gems: 10 });
          chatSys?.('Tin tháp: đội anh chạm tầng ' + attempt.floorCleared + ' Thông Thiên Tháp!');
        }
        questProgress?.('tower', 1);
        toast?.(rewardLine(attempt));
      } else {
        toast?.(failLine(attempt.gate || currentGate()));
      }
    }
    navTo('tower');
  };

  const baseRenderHub = typeof renderHub === 'function' ? renderHub : null;
  if (baseRenderHub) {
    renderHub = function honVietTowerHub() {
      baseRenderHub.apply(this, arguments);
      injectHubLandmark();
    };
  }

  // Đang mở tháp mà thiếu ⚡: cứ 20 giây xem lại, đủ thì vẽ lại cho nút sáng, chưa đủ thì cập nhật số phút.
  setInterval(() => {
    if (typeof ST !== 'object' || ST.screen !== 'tower' || document.hidden) return;
    const btn = document.querySelector('#hvTowerRoot [data-tower-climb][disabled]');
    if (!btn) return;
    if (typeof refreshStamina === 'function') refreshStamina();
    const stamina = Number(P.stamina || 0);
    const cost = typeof TOWER_CLIMB_STAMINA === 'number' ? TOWER_CLIMB_STAMINA : 5;
    if (stamina >= cost) { renderTower(); return; }
    btn.textContent = climbLabel(currentGate(), P.tower?.floor || 1, stamina, cost);
    const chip = document.querySelector('#hvTowerRoot [data-tower-stam]');
    if (chip) chip.textContent = '⚡ ' + stamina;
  }, 20000);

  window.HonVietTower = {
    render: renderTower,
    start: startTower
  };
  injectHubLandmark();
})();

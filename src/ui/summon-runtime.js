(() => {
  if (typeof document === 'undefined' || !document.body) return;
  if (typeof prepareSummonPull !== 'function') return;

  const summonPosters = {}; // SUMMON_POSTERS_BUILD
  let showcaseIndex = 0;
  const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function paintShowcase() {
    const stage = document.querySelector('[data-summon-showcase]');
    if (!stage) return;
    const scene = summonShowcase(showcaseIndex, catalog(), rosterIds(), summonPosters);
    stage.dataset.scene = scene.key;
    stage.innerHTML = `<div class="hv-sum-scene-copy"><span>${scene.eyebrow}</span><h2>${scene.title}</h2><p>Gặp những linh hồn của Giang Hồ</p></div>
      <div class="hv-sum-cast">${scene.heroes.map((hero,i)=>`<figure class="hv-sum-figure cast-${i}"><img src="${escapeHtml(hero.src)}" alt="${escapeHtml(hero.name)}" decoding="async"><figcaption>${escapeHtml(hero.name.split(' — ')[0])}</figcaption></figure>`).join('')}</div>
      <div class="hv-sum-scene-nav" aria-label="Cảnh giới thiệu"><button type="button" data-scene-step="-1" aria-label="Cảnh trước">‹</button><div>${['Giang Hồ','Ảnh Đăng','Phong Vân'].map((name,i)=>`<button type="button" data-scene-index="${i}" aria-label="${name}" aria-pressed="${i===scene.index}">${name}</button>`).join('')}</div><button type="button" data-scene-step="1" aria-label="Cảnh sau">›</button></div>`;
    stage.querySelectorAll('[data-scene-index],[data-scene-step]').forEach(btn=>btn.addEventListener('click',()=>{
      showcaseIndex=btn.hasAttribute('data-scene-index')?Number(btn.dataset.sceneIndex):showcaseIndex+Number(btn.dataset.sceneStep);
      paintShowcase();
    }));
  }

  function commitSummon(next, commandId, source) {
    const run = typeof hvRunCommittedTransaction === 'function' ? hvRunCommittedTransaction : null;
    const apply = player => {
      if (next.gems != null) player.gems = next.gems;
      if (next.pity != null) player.pity = next.pity;
      if (next.heroes) player.heroes = next.heroes;
      if (next.shards) player.shards = next.shards;
      if (next.economy) player.economy = next.economy;
      if (next.summonCount != null) player.summonCount = next.summonCount;
      if (next.freePullDay != null) player.freePullDay = next.freePullDay;
      if (next.flags) player.flags = next.flags;
      if (Array.isArray(next.squad)) player.squad = next.squad;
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
      reason: 'summon',
      mutate: apply
    });
  }

  function fmt(n) {
    return Number(n || 0).toLocaleString('vi-VN');
  }

  function dayNow() {
    return typeof today === 'function' ? today() : 0;
  }

  function catalog() {
    return (typeof DATA === 'object' && DATA.heroes) ? DATA.heroes : {};
  }

  function rosterIds() {
    if (typeof OFFICIAL_ROSTER_12_IDS !== 'undefined' && Array.isArray(OFFICIAL_ROSTER_12_IDS)) {
      return activeRosterIds();
    }
    return Object.keys(catalog()).filter(id => !isRetiredHero(id));
  }

  function openArgs() {
    return {
      heroes: catalog(),
      rosterIds: rosterIds(),
      rng: Math.random.bind(Math),
      day: dayNow(),
      rates: (typeof GACHA === 'object' && GACHA.rates) || GACHA_RATES,
      pityAt: (typeof GACHA === 'object' && GACHA.pityAt) || GACHA_PITY_AT
    };
  }

  function bannerState() {
    const args = openArgs();
    const poolFor = tier => (typeof poolOfCatalog === 'function'
      ? poolOfCatalog(args.rosterIds, args.heroes, tier)
      : (typeof poolOf === 'function' ? poolOf(tier) : []));
    return typeof validateSummonBanner === 'function'
      ? validateSummonBanner(args.rates, poolFor)
      : { ok: true };
  }

  function sparkNow() {
    return Number(P.economy?.spark || 0);
  }

  function pityLeft() {
    const at = (typeof GACHA === 'object' && GACHA.pityAt) || GACHA_PITY_AT;
    return Math.max(0, at - (P.pity || 0));
  }

  function heroName(id) {
    return catalog()[id]?.name || id || 'Kẻ Mất Ngủ';
  }

  // Owner 18/12/2026: bậc hiển thị SSR / SR / S (mã trong code là ssr / ss / s).
  function tierLabel(t) {
    if (typeof heroTierLabel === 'function') return heroTierLabel(t);
    return ({ ssr: 'SSR', ss: 'SR', s: 'S' })[t] || String(t || '').toUpperCase();
  }

  function ratesText() {
    const rates = (typeof GACHA === 'object' && GACHA.rates) || GACHA_RATES;
    return rates.filter(([, w]) => w > 0)
      .map(([t, w]) => (t === SHARD_TIER ? 'Mảnh SSR' : tierLabel(t)) + ' ' + w + '%')
      .join(' · ');
  }

  function ssrIds() {
    // Bé An là SSR đặc biệt, ai cũng có sẵn, nên không nằm trong danh sách chọn bằng Hồi Ức.
    const skip = typeof SUMMON_HERO_EXCLUDED_IDS !== 'undefined' ? SUMMON_HERO_EXCLUDED_IDS : ['be_an'];
    return rosterIds().filter(id => catalog()[id]?.rarity === 'ssr' && !skip.includes(id));
  }

  // Quà tân thủ: tài khoản khởi đầu kiểu gacha có một lượt ×10 miễn phí (owner 18/12/2026).
  function starterReady() {
    return bannerState().ok && P.flags?.starterTenPull === 'ready';
  }

  function freeReady() {
    return bannerState().ok && P.freePullDay !== dayNow();
  }

  function msToMidnightLabel() {
    if (typeof msToMidnight === 'function') return msToMidnight();
    const d = new Date();
    d.setHours(24, 0, 0, 0);
    const m = Math.max(0, d - Date.now());
    return Math.floor(m / 3600000) + 'g' + String(Math.floor(m % 3600000 / 60000)).padStart(2, '0') + 'p';
  }

  function paintResults(pulls) {
    const grid = document.querySelector('[data-summon-grid]');
    if (!grid || !Array.isArray(pulls)) return;
    grid.innerHTML = pulls.map((r, i) => {
      const name = heroName(r.id);
      const sub = r.shard ? ('+' + r.sh + ' mảnh hồn') : r.dup ? ('trùng · +' + r.sh + ' mảnh hồn') : '✨ MỚI GIA NHẬP';
      return `<article class="hv-sum-card t-${r.t}" style="animation-delay:${i * 90}ms" data-summon-card="${r.id}">
        <b class="hv-sum-tier">${r.shard ? 'MẢNH' : tierLabel(r.t)}</b>
        <span>${name}</span>
        <small>${sub}</small>
      </article>`;
    }).join('');
    // Owner 2026-11-04: the roi 3 tang theo tu chat + lat the (summon-reveal.js)
    try {
      window.HV_SUMMON_REVEAL?.play(pulls.map(r => ({ id: r.id, t: r.t, name: heroName(r.id), dup: !!r.dup, shard: !!r.shard, sh: r.sh })), grid);
    } catch (_) {}
  }

  function renderLacquer() {
    const screen = document.getElementById('summonScreen');
    const body = document.getElementById('summonBody');
    if (!body) return;
    screen?.classList.add('hv-summon-live');
    const banner = bannerState();
    const at = (typeof GACHA === 'object' && GACHA.pityAt) || GACHA_PITY_AT;
    const left = pityLeft();
    const pct = Math.max(0, Math.min(100, ((at - left) / at) * 100));
    const sparkNeed = (typeof ECON === 'object' && ECON.sparkSelect) || SPARK_SELECT;
    const spark = sparkNow();
    const cost1 = (typeof GACHA === 'object' && GACHA.cost1) || GACHA_COST1;
    const cost10 = (typeof GACHA === 'object' && GACHA.cost10) || GACHA_COST10;
    const locked = !banner.ok;
    const free = freeReady();
    const starter = starterReady();
    document.getElementById('hvSummonRoot')?.remove();
    body.innerHTML = `
      <div id="hvSummonRoot" data-testid="hv-summon">
        <div class="hv-sum-top">
          <button type="button" class="hv-sum-back" data-summon-back aria-label="Về Thành Chính">‹</button>
          <b>Chiêu Mộ</b>
          <div class="hv-sum-chips">
            <span class="hv-sum-chip" data-summon-gems>💎 ${fmt(P.gems)}</span>
            <span class="hv-sum-chip" data-summon-spark>🕯 ${fmt(spark)}/${sparkNeed}</span>
          </div>
        </div>
        <section class="hv-sum-showcase" data-summon-showcase aria-label="Giới thiệu tướng"></section>
        <div class="hv-sum-panel">
          <div class="hv-sum-panel-heading"><div><span class="hv-sum-kicker">TRIỆU HỒI THƯỜNG</span><h2 data-summon-title>Vòng Chiêu Mộ</h2></div><span class="hv-sum-best">Mảnh SSR → 5 mảnh tướng SSR</span></div>
          <p class="hv-sum-scene-note">Các cảnh giới thiệu dùng chung danh sách và tỉ lệ triệu hồi.</p>
          ${locked ? `<p class="hv-sum-lock" data-summon-lock role="status">Chiêu Mộ tạm khóa: danh sách tướng chưa khớp cấu hình triệu hồi. Ngọc, bảo hiểm và lượt miễn phí được giữ nguyên.</p>` : `<p class="hv-sum-copy">Mỗi lượt tích 1 Hồi Ức · Tướng trùng đổi thành mảnh hồn và Nội Đan.</p>`}
          <div class="hv-sum-meter">
            <div>Còn <b data-summon-pity>${left}</b> lượt nữa chắc chắn SSR</div>
            <i><u style="width:${pct}%"></u></i>
            <small data-summon-rates>${ratesText()}</small>
          </div>
          <div class="hv-sum-free" data-summon-free>${free ? 'Lượt miễn phí hôm nay đang sẵn sàng.' : (locked ? 'Trạng thái lượt miễn phí được giữ nguyên.' : ('Quay lại sau <b>' + msToMidnightLabel() + '</b>.'))}</div>
          ${starter ? `<p class="hv-sum-starter" data-summon-starter-note>Quà tân thủ: một lượt ×10 không tốn ngọc.</p>` : ''}
          <div class="hv-sum-actions">
            ${starter ? `<button type="button" class="hv-sum-btn is-gold" data-summon-pull="starter">Gọi ×10 · Quà tân thủ</button>` : ''}
            ${free ? `<button type="button" class="hv-sum-btn is-gold" data-summon-pull="free" ${locked ? 'disabled' : ''}>Chiêu mộ miễn phí</button>` : ''}
            <button type="button" class="hv-sum-btn" data-summon-pull="1" ${locked ? 'disabled' : ''}>Gọi ×1 · 💎${cost1}</button>
            <button type="button" class="hv-sum-btn is-gold" data-summon-pull="10" ${locked ? 'disabled' : ''}>Gọi ×10 · 💎${cost10}</button>
          </div>
          <details class="hv-sum-spark"><summary>Hồi Ức Tuyển Chọn · ${fmt(spark)}/${sparkNeed}</summary>
            <div class="hv-sum-spark-h">🕯 Hồi Ức Tuyển Chọn · ${sparkNeed}</div>
            <small>Không reset theo banner. Đủ mốc thì tự chọn 1 SSR; đã sở hữu → 30 mảnh + 8 Nội Đan.</small>
            <div class="hv-sum-picks" data-summon-picks>
              ${ssrIds().map(id => `<button type="button" class="hv-sum-pick" data-summon-pick="${id}" ${spark < sparkNeed ? 'disabled' : ''}>${heroName(id)}</button>`).join('')}
            </div>
          </details>
          <div class="hv-sum-grid" data-summon-grid></div>
        </div>
      </div>`;
    paintShowcase();
    const stage = body.querySelector('[data-summon-showcase]');
    let down = null;
    stage.addEventListener('pointerdown', e => { if (!e.target.closest('button')) down={x:e.clientX,y:e.clientY}; });
    stage.addEventListener('pointercancel', () => { down=null; });
    stage.addEventListener('pointerup', e => {
      if (!down) return;
      const dx=e.clientX-down.x,dy=e.clientY-down.y;down=null;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.5){showcaseIndex+=dx<0?1:-1;paintShowcase();}
    });
    body.querySelector('[data-summon-back]')?.addEventListener('click', () => navTo('hub'));
    body.querySelectorAll('[data-summon-pull]').forEach(btn => {
      btn.addEventListener('click', () => {
        const kind = btn.dataset.summonPull;
        if (kind === 'free') honVietSummonPull(1, true);
        else if (kind === 'starter') honVietSummonPull(10, false, true);
        else honVietSummonPull(Number(kind), false);
      });
    });
    body.querySelectorAll('[data-summon-pick]').forEach(btn => {
      btn.addEventListener('click', () => honVietSparkSelect(btn.dataset.summonPick));
    });
  }

  function honVietSummonPull(n, free, starter) {
    if (typeof refreshStamina === 'function') refreshStamina();
    const result = prepareSummonPull(P, { n, free, starter: !!starter, ...openArgs() });
    if (!result.ok) {
      toast?.(result.message);
      return null;
    }
    const cmd = starter
      ? 'summon.starter'
      : free
        ? ('summon.free:' + result.freePullDay)
        : ('summon.pull:' + n + ':' + (P.summonCount || 0));
    if (commitSummon(result, cmd, starter ? 'summon.starter' : free ? 'summon.free' : 'summon.pull').ok) {
      questProgress?.('summon', 1);
      refreshResbar?.();
      if (result.pulls.some(r => r.t === 'ssr')) {
        chatSys?.('Vòng Chiêu Mộ loé sáng — một SSR vừa xuất hiện!');
        toast?.('🌟 SSR xuất hiện ×' + result.pulls.filter(r => r.t === 'ssr').length + '!');
      }
      renderSummon();
      paintResults(result.pulls);
      return result.pulls;
    }
    return null;
  }

  function honVietSparkSelect(id) {
    const result = prepareSparkSelect(P, id, { heroes: catalog() });
    if (!result.ok) {
      toast?.(result.message);
      return;
    }
    if (commitSummon(result, 'summon.spark:' + id + ':' + sparkNow(), 'summon.spark').ok) {
      refreshResbar?.();
      toast?.('🕯 ' + heroName(id) + ': ' + result.msg);
      renderSummon();
    }
  }

  const baseDo = typeof doSummon === 'function' ? doSummon : null;
  doSummon = function honVietDoSummon(n, free) {
    const pulls = honVietSummonPull(n, free);
    if (pulls) return pulls;
    return null;
  };

  const baseRender = typeof renderSummon === 'function' ? renderSummon : null;
  renderSummon = function honVietRenderSummon() {
    if (typeof refreshStamina === 'function') refreshStamina();
    renderLacquer();
    if (!document.getElementById('hvSummonRoot') && baseRender) baseRender();
  };

  const baseSpark = typeof sparkSelectHero === 'function' ? sparkSelectHero : null;
  sparkSelectHero = function honVietSparkSelectHero(id) {
    const result = prepareSparkSelect(P, id, { heroes: catalog() });
    if (!result.ok) return { ok: false, msg: result.message };
    if (commitSummon(result, 'summon.spark:' + id + ':' + sparkNow(), 'summon.spark').ok) {
      return { ok: true, msg: result.msg };
    }
    return baseSpark ? baseSpark(id) : { ok: false, msg: result.message };
  };

  const baseUi = typeof doSummonUI === 'function' ? doSummonUI : null;
  doSummonUI = function honVietDoSummonUI(n, free) {
    const pulls = honVietSummonPull(n, free);
    if (pulls) return pulls;
    if (baseUi && !document.getElementById('hvSummonRoot')) return baseUi(n, free);
  };

  window.HonVietSummon = {
    render: renderSummon,
    pull: honVietSummonPull,
    pick: honVietSparkSelect
  };
})();


(() => {
  if (!document.body) return;
  const stage = 'assets/ui/festival/bbr/gac-den-66477eff.webp';
  const chest = 'assets/ui/festival/bbr/gac-den-lotus-closed-e5cdb858.webp';
  const openedChest = 'assets/ui/festival/bbr/gac-den-lotus-open-1923b60a.webp';
  let dialog, openChest;

  function node(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined) el.textContent = value;
    return el;
  }

  function image(className, src, alt = '') {
    const el = node('img', className);
    el.src = src;
    el.alt = alt;
    el.decoding = 'async';
    return el;
  }

  function action(label, run, className = 'hv-gd-cta') {
    const el = node('button', className, label);
    el.type = 'button';
    el.addEventListener('click', run);
    return el;
  }

  function shell() {
    if (dialog) return;
    dialog = node('dialog', 'hv-gd');
    dialog.setAttribute('aria-labelledby', 'hvGdTitle');
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      openChest = null;
      dialog.replaceChildren();
    });
    document.body.append(dialog);
  }

  function base(phase) {
    const panel = node('div', 'hv-gd-stage');
    panel.dataset.phase = phase;
    const scene = image('hv-gd-scene', stage);
    const title = node('h2', 'hv-gd-title', 'Rương Chí Bảo');
    title.id = 'hvGdTitle';
    const close = action('×', () => dialog.close(), 'hv-gd-close');
    close.setAttribute('aria-label', 'Đóng Rương Chí Bảo');
    const art = node('div', 'hv-gd-art');
    const copy = node('div', 'hv-gd-copy');
    panel.append(scene, title, close, art, copy);
    dialog.replaceChildren(panel);
    return { art, copy };
  }

  function reveal(prize) {
    const { art, copy } = base(prize.type);
    art.classList.add('is-revealed');
    const light = node('i', 'hv-gd-light');
    light.setAttribute('aria-hidden', 'true');
    const openProp = node('span', 'hv-gd-open-prop');
    openProp.append(image('hv-gd-chest', openedChest));
    openProp.style.setProperty('--hv-gd-lid-cutout', 'url(' + JSON.stringify(openedChest) + ')');
    art.append(light, openProp);
    if (prize.src) {
      const item = node('span', 'hv-gd-object');
      item.append(image('hv-gd-prize', prize.src, prize.artLabel || prize.title));
      item.style.setProperty('--hv-gd-cutout', 'url(' + JSON.stringify(prize.src) + ')');
      art.append(item);
    } else art.append(node('span', 'hv-gd-sigil', prize.type === 'shards' ? '✦' : '◇'));
    copy.append(
      node('p', 'hv-gd-label', 'Đã cất vào túi đồ'),
      node('h3', 'hv-gd-reward', prize.title)
    );
    if (prize.detail) copy.append(node('p', 'hv-gd-detail', prize.detail));
    if (prize.progress) {
      const { current, target } = prize.progress;
      const track = node('progress', 'hv-gd-meter');
      track.max = target;
      track.value = Math.min(current, target);
      track.setAttribute('aria-label', 'Tiến độ mảnh tướng');
      const label = node('p', 'hv-gd-detail', (prize.progress.label ? prize.progress.label + ' · ' : '') + current + '/' + target + ' mảnh · ' +
        (current >= target ? 'Đã đủ mảnh' : 'Còn thiếu ' + (target - current) + ' mảnh'));
      copy.append(track, label);
    }
    const done = action(prize.onView ? 'Vào túi đồ' : 'Xong', () => {
      dialog.close();
      prize.onView?.();
    });
    copy.append(done);
    done.focus({ preventScroll: true });
    try {
      window.HonVietSfx?.play?.(prize.type === 'gear' ? 'heal' : 'select', {
        group: 'ui', gain: 0.48, maxDelayMs: 450, accent: { before: 36, after: 360 }
      })?.catch?.(() => {});
    } catch (_) {}
  }

  function show(triggerOpen, count) {
    if (typeof triggerOpen !== 'function' || count < 1) return false;
    shell();
    if (dialog.open) return true;
    openChest = triggerOpen;
    const { art, copy } = base('ready');
    art.append(image('hv-gd-chest', chest));
    const label = node('p', 'hv-gd-detail', 'Đang có ' + count + ' rương');
    label.setAttribute('aria-live', 'polite');
    const open = action('Mở rương', () => {
      if (open.disabled || !openChest) return;
      open.disabled = true;
      let result;
      try { result = openChest(); } catch (_) { result = null; }
      if (result?.ok && result.prize) {
        openChest = null;
        reveal(result.prize);
      } else {
        label.textContent = result?.message || 'Chưa thể mở rương. Vui lòng thử lại.';
        open.disabled = false;
      }
    });
    copy.append(label, open);
    dialog.showModal();
    open.focus({ preventScroll: true });
    return true;
  }

  window.HonVietSupremeChest = Object.freeze({ show });
})();

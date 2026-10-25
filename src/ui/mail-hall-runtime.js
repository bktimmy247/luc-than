(() => {
  if (typeof document === 'undefined' || !document.body) return;
  const body = document.getElementById('mailBody');
  if (!body || document.getElementById('hvMailRoot')) return;

  const root = document.createElement('section');
  root.id = 'hvMailRoot';
  root.setAttribute('aria-label', 'Hòm thư');
  // Popup semantics: a functional screen closes with ✕, not with a back arrow.
  // (#hvMailRoot is only the dimming scrim — the card below leaves the hub
  // visible above and below it, see mail-hall.css.)
  root.innerHTML = `<div class="hv-mail-panel" role="dialog" aria-modal="true" aria-label="Thư tín">
    <header class="hv-mail-top ui-ribbon">
      <b class="ui-ribbon__title">Thư tín</b>
      <button type="button" class="hv-mail-back ui-close" data-mail-close aria-label="Đóng">✕</button>
    </header>
    <div class="hv-mail-stage ui-screen"></div>
  </div>`;
  root.querySelector('.hv-mail-stage').append(body);
  document.body.append(root);

  const syncOpen = name => {
    const open = name === 'mail';
    root.hidden = !open;
    root.classList.toggle('is-open', open);
    document.body.classList.toggle('mail-hall-active', open);
  };

  const baseShowScreen = showScreen;
  showScreen = function showScreenWithMailHall(name) {
    baseShowScreen(name);
    syncOpen(ST.screen);
  };

  // Delegated on the hall itself (never on document): the close button also
  // exists inside #mailBody, which renderMail() re-creates on every claim.
  root.addEventListener('click', event => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    if (target.closest('[data-mail-close]')) { navTo('hub'); return; }
    // Tapping the dimmed hub around the card closes the popup, the way every
    // other popup in the game behaves. Clicks inside the card do nothing.
    if (!target.closest('.hv-mail-panel')) navTo('hub');
  });

  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();

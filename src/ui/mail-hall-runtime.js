(() => {
  if (typeof document === 'undefined' || !document.body) return;
  const body = document.getElementById('mailBody');
  if (!body || document.getElementById('hvMailRoot')) return;

  const root = document.createElement('section');
  root.id = 'hvMailRoot';
  root.setAttribute('aria-label', 'Hòm thư');
  // Popup semantics: a functional screen closes with ✕, not with a back arrow.
  // (Content screens that push a new level use ◄ — see screen-shell.css.)
  root.innerHTML = `<header class="hv-mail-top ui-ribbon">
    <b class="ui-ribbon__title">Thư tín</b>
    <button type="button" class="hv-mail-back ui-close" data-mail-close aria-label="Đóng">✕</button>
  </header>
  <div class="hv-mail-stage ui-screen"></div>`;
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
    const closer = event.target.closest('[data-mail-close]');
    if (closer && root.contains(closer)) navTo('hub');
  });

  syncOpen(typeof ST === 'object' ? ST.screen : '');
})();

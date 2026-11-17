/* Hồn Việt — Thành Chính Tour v1
 * Bàn tay ngón trỏ có hoạt ảnh gõ vào từng nút, dạy đúng đường đi đầu tiên:
 *   Thành Chính → Chinh chiến → Khiêu chiến (biết nút làm gì) → nút quay lại
 *   → Trợ trận → Cường hoá trang bị (tăng sức mạnh) → đóng về Thành Chính.
 *
 * Chèn vào dist/index.html bởi scripts/hub-tour-v1.mjs. IIFE thuần, không import/export.
 *
 * Hợp đồng:
 *   window.__hvHubTour = { wanted, start, next, skip, isActive, current, steps }
 *   Cờ lưu: P.hubTour.seen (save chính) — localStorage chỉ là đường dự phòng.
 *   ?qa=tour : chạy lại trên mọi tài khoản, không ghi cờ.
 */
(() => {
  "use strict";
  if (window.__hvHubTourLoaded) return;
  window.__hvHubTourLoaded = true;

  const STORAGE_KEY = "hv.hubTour.v1";
  const params = new URLSearchParams(location.search);
  const QA_MODE = params.get("qa") === "tour";
  const REQUESTED = params.get("tour") === "1" || QA_MODE;

  const COPY = {
    eyebrow: "HƯỚNG DẪN",
    next: "Tiếp",
    last: "Xong",
    skip: "Bỏ qua"
  };

  /* Mỗi bước: nơi cần tới (enter), nút cần chỉ (targets: selector hoặc {text}),
     và 1-2 câu nói nút đó để làm gì. */
  const STEPS = Object.freeze([
    {
      id: "campaign-enter",
      title: "Chinh chiến",
      body: "Nút này mở tuyến nhiệm vụ chính. Đây là nơi kiếm vàng, thể lực và mở chương mới — vào đây mỗi ngày.",
      targets: ['[data-art-go="campaign"]']
    },
    {
      id: "khieu-chien",
      title: "Nút Khiêu chiến",
      body: "Bấm Khiêu chiến để vào một trận 6 đấu 6, tốn thể lực. Thắng thì qua ải kế tiếp, thua thì đánh lại — không mất gì thêm.",
      enter: "campaign",
      targets: ["#hvCampaignScene .cs-challenge", "#hvCampaignScene .cs-primary", { text: "Khiêu chiến" }, ".chrow .btn.gold"]
    },
    {
      id: "back-hub",
      title: "Nút quay lại",
      body: "Dấu ‹ này đưa về Thành Chính bất cứ lúc nào. Trong game, nút ‹ ở góc trái luôn là đường về.",
      enter: "campaign",
      targets: [{ text: "Thành Chính", scope: "#hvCampaignScene" }, "#hvCampaignScene [data-nav=\"hub\"]", ".pagehdr .back"]
    },
    {
      id: "tro-tran",
      title: "Trợ trận",
      body: "Vào đây để xếp đội hình 6 vị trí và mở trang bị cho tướng.",
      enter: "hub",
      targets: ['[data-art-go="team"]']
    },
    {
      id: "gear-tab",
      title: "Tab Cường hóa",
      body: "Trong Trợ trận, tab Cường hóa là chỗ nâng cấp trang bị đang mặc. Mỗi cấp cộng thêm chỉ số cho tướng.",
      enter: "gear",
      targets: ['[data-gear-tab="enhance"]']
    },
    {
      id: "gear-enhance",
      title: "Cường hoá để mạnh hơn",
      body: "Bấm Cường hóa để đổ vàng và đá vào món đồ đang mặc. Mỗi cấp cộng chỉ số, nút sáng lên khi đủ liệu. Có trần theo phẩm — phẩm càng cao trần càng xa.",
      enter: "gear",
      targets: ["[data-gear-enhance]", "[data-gear-power]"]
    },
    {
      id: "gear-close",
      title: "Xong, về Thành Chính",
      body: "Đóng bảng này rồi quay lại Chinh chiến đánh tiếp. Nhớ: mạnh lên rồi hãy vào ải khó.",
      enter: "gear",
      targets: [{ text: "\u2039" }, "[data-gear-close]", "[data-gear-board]"]
    }
  ]);

  let visible = false;
  let index = 0;
  let refs = null;
  let handled = false;
  let waitTimer = 0;
  let placeTimer = 0;

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

  function savedSeen() {
    try {
      if (typeof P !== "undefined" && P && P.hubTour) return P.hubTour.seen === true;
    } catch (_) {}
    try { return localStorage.getItem(STORAGE_KEY) === "1"; } catch (_) { return false; }
  }

  function markSeen() {
    if (QA_MODE) return;
    try {
      if (typeof P !== "undefined" && P) {
        P.hubTour = P.hubTour || {};
        P.hubTour.seen = true;
        P.hubTour.doneAt = Date.now();
        if (typeof persist === "function") persist();
        return;
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_KEY, "1"); } catch (_) {}
  }

  function injectStyle() {
    if (document.getElementById("hv-hub-tour-style")) return;
    const style = document.createElement("style");
    style.id = "hv-hub-tour-style";
    style.textContent = `
#hvHubTour{position:fixed;inset:0;z-index:2147483000;font-family:Georgia,"Times New Roman",serif;color:#f4ecdc}
#hvHubTour[hidden]{display:none}
#hvHubTour .ht-veil{position:fixed;inset:0;background:radial-gradient(120% 90% at 50% 45%,rgba(6,5,4,.10) 0%,rgba(6,5,4,.46) 62%,rgba(6,5,4,.72) 100%);pointer-events:auto}
#hvHubTour .ht-ring{position:fixed;pointer-events:none;border:2px solid #f0cf86;border-radius:16px;box-shadow:0 0 0 1px rgba(0,0,0,.5),0 0 0 6px rgba(240,207,134,.14),0 0 22px rgba(240,207,134,.5);animation:ht-ring 1.6s ease-in-out infinite}
@keyframes ht-ring{0%,100%{opacity:.92;transform:scale(1)}50%{opacity:.66;transform:scale(1.035)}}
#hvHubTour .ht-hand{position:fixed;width:52px;height:70px;pointer-events:none;transform-origin:50% 4%;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55));animation:ht-tap 1.5s cubic-bezier(.4,0,.3,1) infinite}
@keyframes ht-tap{0%{transform:translateY(6px) rotate(-4deg)}22%{transform:translateY(-2px) rotate(-1deg)}38%{transform:translateY(-9px) rotate(0deg)}55%{transform:translateY(1px) rotate(-2deg)}72%{transform:translateY(-6px) rotate(0deg)}100%{transform:translateY(6px) rotate(-4deg)}}
#hvHubTour .ht-ripple{position:fixed;width:26px;height:26px;margin:-13px 0 0 -13px;border-radius:50%;border:2px solid rgba(240,207,134,.85);pointer-events:none;animation:ht-ripple 1.5s ease-out infinite}
@keyframes ht-ripple{0%,30%{transform:scale(.35);opacity:0}45%{opacity:.85}75%,100%{transform:scale(1.9);opacity:0}}
#hvHubTour .ht-card{position:fixed;width:min(92vw,360px);box-sizing:border-box;padding:14px 16px 12px;border-radius:14px;border:1px solid rgba(240,207,134,.4);background:linear-gradient(160deg,#1b1610 0%,#0c0a08 100%);box-shadow:0 18px 44px rgba(0,0,0,.6);pointer-events:auto}
#hvHubTour .ht-head{display:flex;justify-content:space-between;gap:8px;margin:0 0 6px;font:600 10px/1.2 -apple-system,"Segoe UI",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#f0cf86}
#hvHubTour .ht-head i{color:#8d8272;font-style:normal;letter-spacing:.06em}
#hvHubTour h3{margin:0 0 5px;font-size:17px;line-height:1.25;color:#fdf5e6}
#hvHubTour p{margin:0;font-size:13.5px;line-height:1.55;color:#d3c8b6}
#hvHubTour .ht-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px}
#hvHubTour button{font-family:inherit;cursor:pointer;border-radius:9px}
#hvHubTour .ht-skip{background:none;border:0;color:#9d9280;font-size:12.5px;text-decoration:underline;text-underline-offset:3px;padding:6px 2px}
#hvHubTour .ht-next{border:1px solid rgba(240,207,134,.55);background:linear-gradient(180deg,#f0cf86,#c9a75e);color:#211a10;font-weight:700;font-size:13.5px;padding:9px 18px}
#hvHubTour button:focus-visible{outline:2px solid #fdf1cf;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#hvHubTour .ht-hand,#hvHubTour .ht-ring,#hvHubTour .ht-ripple{animation:none}}
`;
    document.head.appendChild(style);
  }

  const HAND_SVG = `
<svg viewBox="0 0 52 70" width="52" height="70" aria-hidden="true">
  <g stroke="#20170d" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">
    <path d="M22 6.5c-2.6 0-4.6 2.1-4.6 4.7v22.4l-3.6-6.1c-1.3-2.2-4.2-3-6.4-1.7-2.2 1.3-3 4.2-1.7 6.4l7.2 12.4c3 5.1 8.5 8.2 14.4 8.2h2.2c8.1 0 14.7-6.6 14.7-14.7v-9.6c0-2.4-1.9-4.3-4.3-4.3-1.3 0-2.5.6-3.3 1.6-.8-1.4-2.3-2.3-4-2.3-1.1 0-2.1.4-2.8 1.1V13.4c0-2.6-2.1-4.7-4.7-4.7-1.4 0-2.6.6-3.5 1.6-.6-.6-1.4-1-2.3-1z" fill="#f7e8c9"/>
    <path d="M17.6 33.9V11.2" fill="none"/>
  </g>
</svg>`;

  function build() {
    if (refs) return refs;
    injectStyle();
    const root = document.createElement("section");
    root.id = "hvHubTour";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "false");
    root.setAttribute("aria-labelledby", "hvHubTourTitle");
    root.dataset.testid = "hub-tour";
    root.hidden = true;
    root.innerHTML = `
      <div class="ht-veil" data-ht="veil"></div>
      <div class="ht-ring" data-ht="ring" hidden></div>
      <div class="ht-ripple" data-ht="ripple" hidden></div>
      <div class="ht-hand" data-ht="hand">${HAND_SVG}</div>
      <div class="ht-card" data-ht="card">
        <p class="ht-head"><span>${COPY.eyebrow}</span><i data-ht="step"></i></p>
        <h3 id="hvHubTourTitle" data-ht="title"></h3>
        <p data-ht="body"></p>
        <div class="ht-actions">
          <button type="button" class="ht-skip" data-ht="skip">${COPY.skip}</button>
          <button type="button" class="ht-next" data-ht="next">${COPY.next}</button>
        </div>
      </div>`;
    document.body.appendChild(root);

    refs = {
      root,
      veil: root.querySelector('[data-ht="veil"]'),
      ring: root.querySelector('[data-ht="ring"]'),
      ripple: root.querySelector('[data-ht="ripple"]'),
      hand: root.querySelector('[data-ht="hand"]'),
      card: root.querySelector('[data-ht="card"]'),
      step: root.querySelector('[data-ht="step"]'),
      title: root.querySelector('[data-ht="title"]'),
      body: root.querySelector('[data-ht="body"]'),
      next: root.querySelector('[data-ht="next"]'),
      skip: root.querySelector('[data-ht="skip"]')
    };
    refs.next.addEventListener("click", (e) => { e.stopPropagation(); next(); });
    refs.skip.addEventListener("click", (e) => { e.stopPropagation(); finish(true); });
    refs.veil.addEventListener("click", (e) => { e.stopPropagation(); });
    root.addEventListener("keydown", (e) => {
      if (e.key === "Escape") { e.preventDefault(); finish(true); }
      else if (e.key === "Enter" || e.key === "ArrowRight") { e.preventDefault(); next(); }
    });
    return refs;
  }

  function visibleRect(node) {
    if (!node) return null;
    const rects = node.getClientRects();
    if (!rects.length) return null;
    const r = node.getBoundingClientRect();
    if (r.width < 6 || r.height < 6) return null;
    const cs = getComputedStyle(node);
    if (cs.visibility === "hidden" || cs.display === "none" || Number(cs.opacity) === 0) return null;
    return r;
  }

  function findTarget(spec) {
    const list = Array.isArray(spec) ? spec : [spec];
    for (const item of list) {
      if (!item) continue;
      if (typeof item === "string") {
        let node = null;
        try { node = document.querySelector(item); } catch (_) { continue; }
        const r = visibleRect(node);
        if (r) return { node, rect: r };
        continue;
      }
      if (item.text) {
        const wanted = String(item.text).toLowerCase();
        const scope = item.scope ? document.querySelector(item.scope) : document;
        const nodes = (scope || document).querySelectorAll("button, [role=button], .btn, [data-nav]");
        for (const node of nodes) {
          if (!visibleRect(node)) continue;
          const text = (node.textContent || "").toLowerCase();
          if (text.includes(wanted)) return { node, rect: node.getBoundingClientRect() };
        }
      }
    }
    return null;
  }

  function goScreen(kind) {
    try {
      if (kind === "campaign" && typeof navTo === "function") navTo("campaign");
      else if (kind === "hub") {
        const scene = document.getElementById("hvCampaignScene");
        const open = scene && scene.classList.contains("is-open");
        const back = open ? [...scene.querySelectorAll("button, [role=button], [data-nav]")]
          .find((el) => /thành chính/i.test((el.textContent || "").trim())) : null;
        if (back) back.click();
        else if (typeof navTo === "function") navTo("hub");
      }
      else if (kind === "gear") {
        if (typeof navTo === "function") navTo("team");
        setTimeout(() => { try { window.HonVietAccountGear?.openBoard?.(); } catch (_) {} }, 90);
      }
    } catch (_) {}
  }

  function place() {
    if (!visible || !refs) return;
    const step = STEPS[index];
    const found = findTarget(step.targets);
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;

    if (!found) {
      refs.ring.hidden = true;
      refs.hand.hidden = true;
      refs.ripple.hidden = true;
      refs.card.style.left = `${Math.round((vw - refs.card.offsetWidth) / 2)}px`;
      refs.card.style.top = `${Math.round((vh - refs.card.offsetHeight) / 2)}px`;
      return;
    }

    const r = found.rect;
    const pad = 7;
    const box = {
      top: clamp(r.top - pad, 2, vh),
      left: clamp(r.left - pad, 2, vw),
      width: Math.min(r.width + pad * 2, vw - 4),
      height: Math.min(r.height + pad * 2, vh - 4)
    };
    refs.ring.hidden = false;
    refs.ring.style.cssText = `top:${box.top}px;left:${box.left}px;width:${box.width}px;height:${box.height}px`;

    const cx = box.left + box.width / 2;
    const cy = box.top + box.height / 2;
    refs.hand.hidden = false;
    refs.ripple.hidden = false;
    /* Đầu ngón trỏ chạm mép phải của nút (không che chữ), thân tay chếch xuống phải. */
    const tipX = clamp(box.left + box.width * 0.82, 26, vw - 30);
    const tipY = clamp(cy + 4, 26, vh - 40);
    refs.hand.style.left = `${Math.round(tipX - 20)}px`;
    refs.hand.style.top = `${Math.round(tipY - 6)}px`;
    refs.ripple.style.cssText = `top:${Math.round(tipY)}px;left:${Math.round(tipX)}px`;

    const cw = refs.card.offsetWidth;
    const ch = refs.card.offsetHeight;
    const belowRoom = vh - (box.top + box.height);
    let top;
    if (belowRoom >= ch + 26) {
      top = box.top + box.height + 22;
    } else if (box.top > vh * 0.62 && visibleRect(document.querySelector('[data-gear-tab], [data-gear-enhance]'))) {
      /* Nút ở nửa dưới: đẩy thẻ lên đầu màn hình, tránh che bảng nội dung phía trên nút. */
      top = 64;
    } else if (box.top >= ch + 26) {
      top = box.top - ch - 22;
    } else {
      top = clamp(cy + 40, 12, vh - ch - 12);
    }
    const left = clamp(cx - cw / 2, 10, Math.max(10, vw - cw - 10));
    refs.card.style.left = `${Math.round(left)}px`;
    refs.card.style.top = `${Math.round(clamp(top, 10, Math.max(10, vh - ch - 10)))}px`;
  }

  function render() {
    const step = STEPS[index];
    refs.title.textContent = step.title;
    refs.body.textContent = step.body;
    refs.step.textContent = `${index + 1}/${STEPS.length}`;
    refs.next.textContent = index === STEPS.length - 1 ? COPY.last : COPY.next;

    if (step.enter) goScreen(step.enter);

    /* Chờ nút xuất hiện (đổi màn có thể mất vài nhịp), rồi mới đặt tay. */
    clearInterval(waitTimer);
    let tries = 0;
    const settle = () => {
      tries += 1;
      if (!visible) { clearInterval(waitTimer); return; }
      const found = findTarget(step.targets);
      if (found || tries > 30) {
        clearInterval(waitTimer);
        place();
        setTimeout(place, 260);
        setTimeout(place, 620);
      }
    };
    settle();
    waitTimer = setInterval(settle, 120);
  }

  function start() {
    build();
    if (visible) return;
    visible = true;
    handled = true;
    index = 0;
    refs.root.hidden = false;
    render();
    try { refs.next.focus({ preventScroll: true }); } catch (_) {}
  }

  function next() {
    if (!visible) return;
    if (index >= STEPS.length - 1) { finish(false); return; }
    index += 1;
    render();
  }

  function finish(skipped) {
    if (!visible) return;
    visible = false;
    clearInterval(waitTimer);
    if (refs) {
      refs.root.hidden = true;
      refs.ring.hidden = true;
      refs.ripple.hidden = true;
      refs.hand.hidden = true;
    }
    markSeen();
    try {
      window.dispatchEvent(new CustomEvent("hv-hub-tour-done", { detail: { skipped: Boolean(skipped) } }));
    } catch (_) {}
  }

  function wanted() {
    if (visible || handled) return false;
    if (QA_MODE) return true;
    if (REQUESTED) return !savedSeen();
    return !savedSeen();
  }

  window.addEventListener("resize", () => {
    if (!visible) return;
    clearTimeout(placeTimer);
    placeTimer = setTimeout(place, 120);
  }, { passive: true });

  window.__hvHubTour = {
    steps: STEPS,
    wanted,
    start,
    next,
    skip: () => finish(true),
    isActive: () => visible,
    current: () => (visible ? STEPS[index].id : null)
  };

  /* Chờ tới khi sảnh dựng xong và hết màn đăng nhập rồi mới mở tour. */
  let bootTries = 0;
  const boot = setInterval(() => {
    bootTries += 1;
    if (!wanted() || bootTries > 80) { clearInterval(boot); return; }
    const hub = document.querySelector(".art-hub");
    const gate = document.querySelector("#hvLoginContinue");
    const gateOpen = gate && gate.getClientRects().length && getComputedStyle(gate).visibility !== "hidden";
    if (hub && !gateOpen) { clearInterval(boot); start(); }
  }, 350);
})();

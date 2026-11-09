/* Hồn Việt — Battle Tutorial v1
 * Coach-mark 5 bước cho TRẬN ĐẦU TIÊN của tài khoản.
 *
 * Được chèn vào dist/battle.html bởi scripts/battle-tutorial-v1.mjs (build step).
 * Tuyệt đối KHÔNG dùng import/export: file chạy trực tiếp trong <script> của battle.html.
 *
 * Hợp đồng:
 *   - battle.html gọi window.__hvBattleTutorialGate(fn) thay cho việc gọi thẳng beginBattle().
 *     + Nếu không phải trận đầu (hoặc đã xem) -> fn() chạy ngay, không chặn gì.
 *     + Nếu là trận đầu -> giữ fn lại, mở hướng dẫn; xong/bỏ qua mới chạy fn.
 *   - Khi xong: postMessage({source:'hon-viet-battle', type:'battle-tutorial-done'})
 *     để index.html lưu cờ vào save; localStorage là đường dự phòng khi chạy trực tiếp.
 *   - ?qa=tutorial : mở lại hướng dẫn trên mọi trận, KHÔNG ghi cờ (không làm bẩn save của chủ).
 */
(() => {
  "use strict";
  if (window.__hvBattleTutorialLoaded) return;
  window.__hvBattleTutorialLoaded = true;

  const STORAGE_KEY = "hv.battleTutorial.v1";
  const params = new URLSearchParams(location.search);
  const EMBEDDED = params.get("embedded") === "1";
  const QA_MODE = params.get("qa") === "tutorial";
  const REQUESTED = params.get("tutorial") === "1" || QA_MODE;

  let storedDone = false;
  try { storedDone = localStorage.getItem(STORAGE_KEY) === "1"; } catch (_) { /* private mode */ }

  /* Mỗi bước: title/body ngắn, targets là danh sách selector ưu tiên.
     Phần tử đầu tiên đang thật sự nhìn thấy sẽ được khoanh sáng; không có thì thẻ nằm giữa. */
  const STEPS = Object.freeze([
    {
      id: "formation",
      title: "Đội hình 6 đấu 6",
      body: "Phe Lạc Việt đối đầu Hắc Triều. Thanh trên cùng cho biết số tướng còn sống và hiệp hiện tại — trận kéo dài tối đa 15 hiệp.",
      targets: [".battle-ribbon", "#roundDisplay", ".team-score--player"]
    },
    {
      id: "objective",
      title: "Mục tiêu trận",
      body: "Mỗi ải có mục tiêu riêng. Hoàn thành trước khi hết hiệp; quá hạn sẽ xét theo tổng HP còn lại rồi số tướng sống.",
      targets: ["#objectiveHud", ".feature-pills", "#battleStatus"]
    },
    {
      id: "skills",
      title: "Nộ khí và kỹ năng",
      body: "Đánh thường tích nộ khí. Đủ nộ thì chạm kỹ năng ở bàn điều khiển dưới sân rồi chọn mục tiêu; đầy 100 nộ dùng tuyệt kỹ. Bật Tự động thì máy lo phần này.",
      targets: ["#actionButtons", "#combatFocusHud"]
    },
    {
      id: "controls",
      title: "Tự động và tốc độ",
      body: "Bấm ◇ Tự động để máy đánh hộ, bấm ›› để tăng tốc trận. Giành lại quyền đánh bất cứ lúc nào bằng cách tắt Tự động.",
      targets: [".quick-controls", "#autoButton", "#speedButton"]
    },
    {
      id: "ready",
      title: "Sẵn sàng xuất trận",
      body: "Hướng dẫn đến đây là hết. Giữ tốc độ 1× ở trận đầu để xem trọn pose và đường bay của đòn đánh.",
      targets: []
    }
  ]);

  const COPY = {
    eyebrow: "HƯỚNG DẪN ĐẦU TRẬN",
    next: "Tiếp",
    last: "Vào trận",
    skip: "Bỏ qua hướng dẫn"
  };

  let visible = false;
  let index = 0;
  let pendingNext = null;
  let refs = null;
  let repositionTimer = 0;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function injectStyle() {
    if (document.getElementById("hv-battle-tutorial-style")) return;
    const style = document.createElement("style");
    style.id = "hv-battle-tutorial-style";
    style.textContent = `
#hvBattleTutorial{position:fixed;inset:0;z-index:9998;pointer-events:none;font-family:Georgia,"Times New Roman",serif;color:#f4ecdc}
#hvBattleTutorial[hidden]{display:none}
#hvBattleTutorial .hvt-dim{position:fixed;background:rgba(5,4,3,.74);pointer-events:auto;transition:opacity .18s ease}
#hvBattleTutorial .hvt-ring{position:fixed;pointer-events:none;border:2px solid #e9cb84;border-radius:16px;box-shadow:0 0 0 1px rgba(0,0,0,.55),0 0 22px rgba(233,203,132,.42);transition:top .22s ease,left .22s ease,width .22s ease,height .22s ease,opacity .18s ease}
#hvBattleTutorial .hvt-card{position:fixed;pointer-events:auto;width:min(92vw,384px);box-sizing:border-box;padding:16px 18px 14px;border-radius:14px;border:1px solid rgba(233,203,132,.38);background:linear-gradient(160deg,#1a1511 0%,#0c0a08 100%);box-shadow:0 18px 44px rgba(0,0,0,.62),inset 0 1px 0 rgba(255,255,255,.05);transition:top .22s ease,left .22s ease,opacity .18s ease}
#hvBattleTutorial .hvt-eyebrow{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px;font:600 10px/1.2 -apple-system,"Segoe UI",Arial,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#e9cb84}
#hvBattleTutorial .hvt-step{color:#8d8272;letter-spacing:.08em}
#hvBattleTutorial h3{margin:0 0 6px;font-size:18px;line-height:1.25;color:#fbf3e2}
#hvBattleTutorial p{margin:0;font-size:14px;line-height:1.55;color:#cfc4b2}
#hvBattleTutorial .hvt-dots{display:flex;gap:5px;margin:12px 0 10px}
#hvBattleTutorial .hvt-dot{width:6px;height:6px;border-radius:50%;background:rgba(233,203,132,.28)}
#hvBattleTutorial .hvt-dot.is-on{background:#e9cb84;box-shadow:0 0 6px rgba(233,203,132,.7)}
#hvBattleTutorial .hvt-actions{display:flex;align-items:center;justify-content:space-between;gap:10px}
#hvBattleTutorial button{font-family:inherit;cursor:pointer;border-radius:9px;transition:transform .12s ease,filter .12s ease}
#hvBattleTutorial button:active{transform:translateY(1px)}
#hvBattleTutorial .hvt-skip{background:none;border:0;padding:8px 2px;font-size:12.5px;color:#9d9280;text-decoration:underline;text-underline-offset:3px}
#hvBattleTutorial .hvt-next{flex:0 0 auto;border:1px solid rgba(233,203,132,.55);background:linear-gradient(180deg,#e9cb84,#c6a45c);color:#211a10;font-weight:700;font-size:13.5px;padding:10px 18px;letter-spacing:.02em}
#hvBattleTutorial .hvt-next:hover{filter:brightness(1.06)}
#hvBattleTutorial button:focus-visible{outline:2px solid #fdf1cf;outline-offset:2px}
@media (prefers-reduced-motion:reduce){#hvBattleTutorial .hvt-dim,#hvBattleTutorial .hvt-ring,#hvBattleTutorial .hvt-card,#hvBattleTutorial button{transition:none}}
`;
    document.head.appendChild(style);
  }

  function build() {
    if (refs) return refs;
    injectStyle();
    const root = document.createElement("section");
    root.id = "hvBattleTutorial";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "hvBattleTutorialTitle");
    root.dataset.testid = "battle-tutorial";
    root.hidden = true;

    const dims = ["top", "bottom", "left", "right"].map((side) => {
      const div = document.createElement("div");
      div.className = "hvt-dim";
      div.dataset.side = side;
      root.appendChild(div);
      return div;
    });

    const ring = document.createElement("div");
    ring.className = "hvt-ring";
    ring.setAttribute("aria-hidden", "true");
    root.appendChild(ring);

    const card = document.createElement("div");
    card.className = "hvt-card";
    card.innerHTML = `
      <p class="hvt-eyebrow"><span>${COPY.eyebrow}</span><span class="hvt-step" data-hvt="step"></span></p>
      <h3 id="hvBattleTutorialTitle" data-hvt="title"></h3>
      <p data-hvt="body"></p>
      <div class="hvt-dots" aria-hidden="true" data-hvt="dots"></div>
      <div class="hvt-actions">
        <button type="button" class="hvt-skip" data-hvt="skip">${COPY.skip}</button>
        <button type="button" class="hvt-next" data-hvt="next">${COPY.next}</button>
      </div>`;
    root.appendChild(card);

    document.body.appendChild(root);

    refs = {
      root,
      dims,
      ring,
      card,
      title: card.querySelector('[data-hvt="title"]'),
      body: card.querySelector('[data-hvt="body"]'),
      step: card.querySelector('[data-hvt="step"]'),
      dots: card.querySelector('[data-hvt="dots"]'),
      next: card.querySelector('[data-hvt="next"]'),
      skip: card.querySelector('[data-hvt="skip"]')
    };

    refs.next.addEventListener("click", (event) => { event.stopPropagation(); step(1); });
    refs.skip.addEventListener("click", (event) => { event.stopPropagation(); finish(true); });
    dims.forEach((dim) => dim.addEventListener("click", (event) => { event.stopPropagation(); step(1); }));

    root.addEventListener("keydown", (event) => {
      if (event.key === "Escape") { event.preventDefault(); finish(true); }
      else if (event.key === "Enter" || event.key === "ArrowRight") { event.preventDefault(); step(1); }
    });

    return refs;
  }

  /* Phần tử chỉ được khoanh khi THẬT SỰ nhìn thấy (cha không hidden, có kích thước). */
  function findTarget(selectors) {
    for (const selector of selectors || []) {
      let node = null;
      try { node = document.querySelector(selector); } catch (_) { continue; }
      if (!node) continue;
      const rects = node.getClientRects();
      if (!rects.length) continue;
      const rect = node.getBoundingClientRect();
      if (rect.width < 8 || rect.height < 8) continue;
      const style = getComputedStyle(node);
      if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) continue;
      return node;
    }
    return null;
  }

  function paintDims(box, vw, vh) {
    const [top, bottom, left, right] = refs.dims;
    if (!box) {
      top.style.cssText = "top:0;left:0;width:100%;height:100%";
      [bottom, left, right].forEach((dim) => { dim.style.cssText = "top:0;left:0;width:0;height:0"; });
      return;
    }
    const gap = 0;
    top.style.cssText = `top:0;left:0;width:${vw}px;height:${Math.max(0, box.top - gap)}px`;
    bottom.style.cssText = `top:${box.top + box.height + gap}px;left:0;width:${vw}px;height:${Math.max(0, vh - (box.top + box.height + gap))}px`;
    left.style.cssText = `top:${Math.max(0, box.top)}px;left:0;width:${Math.max(0, box.left)}px;height:${box.height}px`;
    right.style.cssText = `top:${Math.max(0, box.top)}px;left:${box.left + box.width}px;width:${Math.max(0, vw - (box.left + box.width))}px;height:${box.height}px`;
  }

  function place() {
    if (!visible || !refs) return;
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const current = STEPS[index];
    const node = findTarget(current.targets);
    let box = null;

    if (node) {
      const rect = node.getBoundingClientRect();
      const pad = 8;
      box = {
        top: clamp(rect.top - pad, 4, vh),
        left: clamp(rect.left - pad, 4, vw),
        width: Math.min(rect.width + pad * 2, vw - 8),
        height: Math.min(rect.height + pad * 2, vh - 8)
      };
      refs.ring.hidden = false;
      refs.ring.style.cssText = `top:${box.top}px;left:${box.left}px;width:${box.width}px;height:${box.height}px`;
    } else {
      refs.ring.hidden = true;
    }

    paintDims(box, vw, vh);

    /* Đo thẻ sau khi đổi nội dung, rồi chọn phía đặt thẻ. */
    refs.card.style.visibility = "hidden";
    refs.card.style.top = "0px";
    refs.card.style.left = "0px";
    const cardW = refs.card.offsetWidth || Math.min(vw * 0.92, 384);
    const cardH = refs.card.offsetHeight || 190;

    let left = (vw - cardW) / 2;
    let top;
    if (!box) {
      top = Math.max(16, (vh - cardH) / 2);
    } else {
      const spaceBelow = vh - (box.top + box.height);
      const spaceAbove = box.top;
      if (spaceBelow >= cardH + 24) top = box.top + box.height + 20;
      else if (spaceAbove >= cardH + 24) top = box.top - cardH - 20;
      else top = vh - cardH - 16;
      left = clamp(box.left + box.width / 2 - cardW / 2, 12, Math.max(12, vw - cardW - 12));
    }
    top = clamp(top, 12, Math.max(12, vh - cardH - 12));

    refs.card.style.left = `${Math.round(left)}px`;
    refs.card.style.top = `${Math.round(top)}px`;
    refs.card.style.visibility = "";
  }

  function render() {
    const current = STEPS[index];
    refs.title.textContent = current.title;
    refs.body.textContent = current.body;
    refs.step.textContent = `${index + 1}/${STEPS.length}`;
    refs.dots.innerHTML = STEPS.map((_, i) => `<span class="hvt-dot${i === index ? " is-on" : ""}"></span>`).join("");
    refs.next.textContent = index === STEPS.length - 1 ? COPY.last : COPY.next;
    place();
  }

  function openTutorial() {
    build();
    if (visible) return;
    visible = true;
    index = 0;
    refs.root.hidden = false;
    render();
    /* Trễ vài nhịp để layout HUD và transition của vòng sáng ổn định rồi mới chốt toạ độ. */
    setTimeout(place, 60);
    setTimeout(place, 320);
    setTimeout(place, 700);
    if (!window.__hvBattleTutorialUserGesture) {
      try { refs.next.focus({ preventScroll: true }); } catch (_) {}
    }
  }

  function step(delta) {
    if (!visible) return;
    const next = index + delta;
    if (next >= STEPS.length) { finish(false); return; }
    index = Math.max(0, next);
    render();
  }

  function finish(skipped) {
    if (!visible) return;
    visible = false;
    if (refs) {
      refs.root.hidden = true;
      refs.ring.hidden = true;
      refs.card.style.visibility = "";
    }

    if (!QA_MODE) {
      try { localStorage.setItem(STORAGE_KEY, "1"); } catch (_) {}
      if (EMBEDDED) {
        try {
          /* Cùng phong bì với cầu nối chung (tests/settlement-navigation.test.mjs
             bắt mọi parent.postMessage phải có schema + sequence + origin). */
          parent.postMessage({
            schema:"hon-viet-battle/v1",
            schemaVersion:1,
            sequence:(window.__HV_MESSAGE_SEQUENCE=(window.__HV_MESSAGE_SEQUENCE||0)+1),
            origin:location.origin,
            source:"hon-viet-battle",
            type:"battle-tutorial-done",
            payload:{
              sessionId: params.get("session") || "",
              skipped: Boolean(skipped),
              steps: STEPS.length
            }
          }, "*");
        } catch (_) {}
      }
    }

    const callback = pendingNext;
    pendingNext = null;
    if (typeof callback === "function") {
      try { callback(); } catch (error) { console.error("[battle-tutorial] không mở được trận", error); }
    }
  }

  window.addEventListener("resize", () => {
    if (!visible) return;
    clearTimeout(repositionTimer);
    repositionTimer = setTimeout(place, 120);
  }, { passive: true });
  window.addEventListener("orientationchange", () => {
    if (!visible) return;
    setTimeout(place, 260);
  }, { passive: true });

  /* Cổng chặn cho battle.html.
   *   __hvBattleTutorial.wanted()      -> có phải trận đầu và chưa xử lý hướng dẫn?
   *   __hvBattleTutorial.show(beginBattle) -> mở hướng dẫn, giữ beginBattle tới khi xong.
   * battle.html phải gọi __hvNotifyBattleReady() TRƯỚC khi show(), vì index.html còn
   * đang phủ tấm "Đang vào trận…" cho tới khi nhận battle-ready. */
  let handled = false;

  function wantsTutorial() {
    if (!REQUESTED) return false;
    if (visible || handled) return false;
    return QA_MODE ? true : !storedDone;
  }

  function showTutorial(next) {
    if (visible) return true;
    pendingNext = typeof next === "function" ? next : null;
    handled = true;
    try {
      openTutorial();
      return true;
    } catch (error) {
      console.error("[battle-tutorial] không dựng được hướng dẫn, vào trận luôn", error);
      finish(true);
      return false;
    }
  }

  /* Dành cho QA và bài test. */
  window.__hvBattleTutorial = {
    steps: STEPS,
    wanted: wantsTutorial,
    show: showTutorial,
    isActive: () => visible,
    next: () => step(1),
    skip: () => finish(true),
    current: () => (visible ? STEPS[index].id : null)
  };
})();

/* "My art world": a gallery wall of Elham's drawings and paintings (canvas and paper works)
   with museum-style labels and a full-size viewer. */
(function () {
  "use strict";
  const state = { medium: "all" };
  let current = -1, list = [], lastFocus = null;

  function frame(a, i, S) {
    const img = a.image && S.safeUrl(a.image);
    const medium = a.medium === "paper" ? "paper" : "canvas";
    return `<figure class="art ${medium}">
      <button class="art-frame" data-art="${i}" aria-label="${S.esc(S.tr(a.title) || S.t("art.untitled"))}">
        <span class="mat">${img ? `<img src="${S.esc(a.image)}" alt="${S.esc(S.tr(a.title))}" loading="lazy">` : `<span class="blank"><i class="fa-solid fa-palette"></i></span>`}</span>
      </button>
      <figcaption class="plaque"><b>${S.esc(S.tr(a.title) || S.t("art.untitled"))}</b><span>${S.esc(meta(a, S))}</span></figcaption>
    </figure>`;
  }
  const meta = (a, S) => [a.technique && S.t("art.tech." + a.technique), a.medium && S.t("art.medium." + a.medium), a.size, a.year && S.kuNum(a.year)].filter(Boolean).join(" · ");

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="gallery"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    const all = (S.data.art || []).map((a, i) => ({ ...a, _i: i }));
    list = all.filter((a) => state.medium === "all" || a.medium === state.medium);
    const n = (m) => all.filter((a) => a.medium === m).length;
    const chip = (v, label, c) => `<button class="chip-btn${state.medium === v ? " on" : ""}" data-medium="${v}">${esc(label)}${c != null ? ` <span>${esc(k(c))}</span>` : ""}</button>`;
    if (!all.length) {
      box.innerHTML = `<div class="wall"><div class="gallery">${[0, 1, 2].map((j) => `<figure class="art ${j === 1 ? "paper" : "canvas"} empty"><div class="art-frame"><span class="mat"><span class="blank"><i class="fa-solid ${["fa-palette", "fa-pencil", "fa-paintbrush"][j]}"></i></span></span></div>
        <figcaption class="plaque"><b>${esc(t("art.soonTitle"))}</b><span>${esc(t("art.medium." + (j === 1 ? "paper" : "canvas")))}</span></figcaption></figure>`).join("")}</div></div>
        <p class="lib-empty">${esc(t("art.empty"))}</p>`;
      return;
    }
    box.innerHTML = `<p class="lib-stats">${esc(k(all.length))} ${esc(t("art.works"))} · ${esc(k(n("canvas")))} ${esc(t("art.medium.canvas"))} · ${esc(k(n("paper")))} ${esc(t("art.medium.paper"))}</p>
      <div class="chips-row" style="margin-bottom:18px">${chip("all", t("art.all"))}${chip("canvas", t("art.medium.canvas"), n("canvas"))}${chip("paper", t("art.medium.paper"), n("paper"))}</div>
      <div class="wall"><div class="gallery">${list.map((a, j) => frame(a, j, S)).join("")}</div></div>
      <p class="muted small lib-hint"><i class="fa-regular fa-hand-pointer"></i> ${esc(t("art.hint"))}</p>`;
  }

  function show(j) {
    const S = window.SITE, a = list[j];
    if (!a) return;
    current = j;
    const t = S.t, esc = S.esc, desc = S.tr(a.desc);
    const v = document.querySelector(".art-viewer") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "art-viewer" }));
    v.innerHTML = `<div class="av-backdrop" data-av-close></div>
      <div class="av-box" role="dialog" aria-modal="true" aria-label="${esc(S.tr(a.title) || t("art.untitled"))}">
        <button class="av-x" data-av-close aria-label="${esc(t("books.close"))}"><i class="fa-solid fa-xmark"></i></button>
        ${list.length > 1 ? `<button class="av-nav prev" data-av-step="-1" aria-label="${esc(t("art.prev"))}"><i class="fa-solid fa-chevron-left flip"></i></button><button class="av-nav next" data-av-step="1" aria-label="${esc(t("art.next"))}"><i class="fa-solid fa-chevron-right flip"></i></button>` : ""}
        <div class="av-img ${a.medium === "paper" ? "paper" : "canvas"}">${a.image && S.safeUrl(a.image) ? `<img src="${esc(a.image)}" alt="${esc(S.tr(a.title))}">` : ""}</div>
        <div class="av-info"><h2>${esc(S.tr(a.title) || t("art.untitled"))}</h2><p class="muted">${esc(meta(a, S))}</p>${desc ? `<p class="av-desc">${esc(desc)}</p>` : ""}
          <p class="muted small">${S.kuNum(j + 1)} / ${S.kuNum(list.length)}</p></div>
      </div>`;
    v.classList.add("open"); document.documentElement.classList.add("no-scroll");
    v.querySelector(".av-x").focus();
  }
  function close() {
    const v = document.querySelector(".art-viewer.open");
    if (!v) return;
    v.classList.remove("open"); document.documentElement.classList.remove("no-scroll"); current = -1;
    if (lastFocus) lastFocus.focus();
  }
  const step = (d) => { if (current >= 0 && list.length) show((current + d + list.length) % list.length); };

  document.addEventListener("click", (e) => {
    const f = e.target.closest("[data-art]");
    if (f) { lastFocus = f; show(Number(f.dataset.art)); return; }
    if (e.target.closest("[data-av-close]")) { close(); return; }
    const s = e.target.closest("[data-av-step]");
    if (s) { step(Number(s.dataset.avStep)); return; }
    const m = e.target.closest("[data-medium]");
    if (m) { state.medium = m.dataset.medium; render(); }
  });
  document.addEventListener("keydown", (e) => {
    if (current < 0) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight") step(document.documentElement.dir === "rtl" ? -1 : 1);
    else if (e.key === "ArrowLeft") step(document.documentElement.dir === "rtl" ? 1 : -1);
  });
  document.addEventListener("site:render", render);
})();

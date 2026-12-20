/* "My library" page: a wooden bookcase of books Elham has read, a details card for each book,
   and a reading corner where visitors can suggest a book (sent by email through FormSubmit). */
(function () {
  "use strict";
  const COLORS = { burgundy: "#7b2d34", forest: "#2f5a42", navy: "#2b3f63", mustard: "#b8892b", teal: "#2c6b6b", walnut: "#6b4a2f", plum: "#5d3a5a", rust: "#a4532f", olive: "#5f6b33", slate: "#4b5563", cream: "#d9c9a3", rose: "#a85d68" };
  const CAT_COLOR = { novel: "burgundy", classics: "walnut", poetry: "plum", history: "rust", philosophy: "navy", psychology: "teal", selfdev: "mustard", science: "forest", tech: "slate", biography: "olive", religion: "cream", children: "rose", academic: "forest", other: "walnut" };
  const LANGS = ["en", "tr", "ku", "ar", "fa", "other"];
  const DECOR = ["🪴", "🕯️", "☕", "🌍", "🕰️", "📜"];
  const state = { lang: "all", cat: "all", q: "" };
  let lastFocus = null;

  const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  const colorOf = (b) => COLORS[b.color] || COLORS[CAT_COLOR[b.category] || "walnut"];
  const light = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
  const stars = (n, S) => { n = Math.max(0, Math.min(5, Number(n) || 0)); return n ? `<span class="stars" aria-label="${n}/5">${"★".repeat(n)}<span class="off">${"★".repeat(5 - n)}</span></span>` : ""; };
  const rtlScript = (s) => /[\u0600-\u06FF]/.test(String(s || ""));

  function bookHtml(b, i, S) {
    const c = colorOf(b), hgt = 168 + (hash(b.title) % 42), wid = Math.max(34, Math.min(58, 26 + String(b.title || "").length * 0.9 + (hash(b.author) % 8)));
    const dark = !light(c);
    return `<div class="slot"><button class="book${dark ? "" : " lt"}" data-book="${i}" style="--c:${c};height:${hgt}px;width:${Math.round(wid)}px" aria-label="${S.esc(b.title)}${b.author ? " — " + S.esc(b.author) : ""}">
      <span class="band t"></span><span class="spine-title${rtlScript(b.title) ? " rtl" : ""}">${S.esc(b.title)}</span>${b.author ? `<span class="spine-author">${S.esc(String(b.author).split(/\s+/).slice(-1)[0])}</span>` : ""}<span class="band b"></span>
      <span class="lang-tag">${S.esc(String(b.language || "").toUpperCase().slice(0, 2))}</span></button></div>`;
  }

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="library"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    const everything = (S.data.books || []).map((b, i) => ({ ...b, _i: i }));
    const reading = everything.filter((b) => b.status === "reading");
    const books = everything.filter((b) => b.status !== "reading");
    const langs = LANGS.filter((l) => books.some((b) => b.language === l));
    const cats = Object.keys(CAT_COLOR).filter((c) => books.some((b) => b.category === c));
    const q = state.q.trim().toLowerCase();
    const shown = books.filter((b) => (state.lang === "all" || b.language === state.lang) && (state.cat === "all" || b.category === state.cat) &&
      (!q || [b.title, b.author, S.tr(b.note)].join(" ").toLowerCase().includes(q)));
    const chip = (kind, val, label, n) => `<button class="chip-btn${state[kind] === val ? " on" : ""}" data-f="${kind}" data-v="${esc(val)}">${esc(label)}${n != null ? ` <span>${esc(k(n))}</span>` : ""}</button>`;
    let shelf = shown.map((b) => bookHtml(b, b._i, S));
    // a few cozy objects between the books
    if (shelf.length) for (let i = 0, d = 0; i < DECOR.length && d < shelf.length; i++, d += 9) shelf.splice(Math.min(shelf.length, d + 6 + i), 0, `<div class="slot deco" aria-hidden="true"><span>${DECOR[i]}</span></div>`);
    else shelf = DECOR.slice(0, 4).map((e) => `<div class="slot deco" aria-hidden="true"><span>${e}</span></div>`);
    const stat = books.length ? `<p class="lib-stats">${esc(k(books.length))} ${esc(t("books.booksRead"))} · ${esc(k(langs.length))} ${esc(t("books.languages"))} · ${esc(k(cats.length))} ${esc(t("books.categories"))}</p>` : "";
    const nowHtml = !reading.length ? "" : `<section class="now-reading"><h2><i class="fa-solid fa-book-open-reader"></i> ${esc(t("books.nowReading"))}</h2>
      <div class="lectern">${reading.map((b) => {
        const pr = Math.max(0, Math.min(100, Number(b.progress) || 0)), c = colorOf(b);
        const cover = b.cover && S.safeUrl(b.cover) ? `<img src="${esc(b.cover)}" alt="${esc(b.title)}">` : `<span class="gen-cover mini${light(c) ? " lt" : ""}" style="--c:${c}"><span class="gc-t">${esc(b.title)}</span></span>`;
        return `<button class="now-book" data-book="${b._i}"><span class="nb-cover">${cover}<span class="ribbon"></span></span>
          <span class="nb-info"><b>${esc(b.title)}</b><span>${esc(b.author || "")}</span>
          ${b.started ? `<span class="muted small">${esc(t("books.started"))}: ${S.fmtDate(b.started)}</span>` : ""}
          ${pr ? `<span class="progress" aria-label="${pr}%"><span style="width:${pr}%"></span></span><span class="muted small">${esc(k(pr))}%</span>` : ""}</span></button>`;
      }).join("")}</div></section>`;
    box.innerHTML = `
      ${nowHtml}
      ${stat}
      ${books.length ? `<div class="lib-filters">
        <div class="chips-row">${chip("lang", "all", t("books.allLangs"))}${langs.map((l) => chip("lang", l, t("books.lang." + l), books.filter((b) => b.language === l).length)).join("")}</div>
        <div class="chips-row">${chip("cat", "all", t("books.allCats"))}${cats.map((c) => chip("cat", c, t("books.cat." + c), books.filter((b) => b.category === c).length)).join("")}</div>
        <label class="search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" data-lib-q value="${esc(state.q)}" placeholder="${esc(t("books.search"))}"></label>
      </div>` : ""}
      <div class="bookcase"><div class="crown"></div><div class="shelves">${shelf.join("")}</div><div class="plinth"></div></div>
      ${!books.length ? `<p class="lib-empty">${esc(t("books.empty"))}</p>` : !shown.length ? `<p class="lib-empty">${esc(t("books.none"))}</p>` : `<p class="muted small lib-hint"><i class="fa-regular fa-hand-pointer"></i> ${esc(t("books.hint"))}</p>`}`;
    renderCorner(S);
  }

  // "2003", "2026-03" or "2026-03-14" -> shown in the visitor's language
  const finishedText = (b, S) => S.fmtDate(String(b.finished || b.readYear || "").trim());
  function openBook(i) {
    const S = window.SITE, b = (S.data.books || [])[i];
    if (!b) return;
    const t = S.t, esc = S.esc, k = S.kuNum, c = colorOf(b);
    const cover = b.cover && S.safeUrl(b.cover) ? `<img src="${esc(b.cover)}" alt="${esc(b.title)}" loading="lazy">`
      : `<div class="gen-cover${light(c) ? " lt" : ""}" style="--c:${c}"><span class="gc-t${rtlScript(b.title) ? " rtl" : ""}">${esc(b.title)}</span><span class="gc-a">${esc(b.author || "")}</span><span class="gc-orn">❦</span></div>`;
    const rows = [[t("books.author"), b.author], [t("books.language"), b.language && t("books.lang." + b.language)], [t("books.category"), b.category && t("books.cat." + b.category)],
      [t("books.translator"), b.translator], [t("books.started"), b.started && S.fmtDate(b.started)],
      [t("books.finished"), finishedText(b, S)], [t("books.pages"), b.pages && k(b.pages)]].filter(([, v]) => v);
    const pr = b.status === "reading" ? Math.max(0, Math.min(100, Number(b.progress) || 0)) : 0;
    const note = S.tr(b.note);
    const dlg = document.querySelector(".book-modal") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "book-modal" }));
    dlg.innerHTML = `<div class="bm-backdrop" data-close></div><div class="bm-card" role="dialog" aria-modal="true" aria-labelledby="bm-title">
      <button class="bm-x" data-close aria-label="${esc(t("books.close"))}"><i class="fa-solid fa-xmark"></i></button>
      <div class="bm-cover">${cover}</div>
      <div class="bm-body">
        <p class="eyebrow">${esc(t(b.status === "reading" ? "books.nowReading" : "books.fromLibrary"))}</p>
        <h2 id="bm-title" class="${rtlScript(b.title) ? "rtl" : ""}">${esc(b.title)}</h2>
        ${b.subtitle ? `<p class="muted">${esc(b.subtitle)}</p>` : ""}
        ${stars(b.rating, S)}
        <dl>${rows.map(([l, v]) => `<dt>${esc(l)}</dt><dd>${esc(v)}</dd>`).join("")}</dl>
        ${pr ? `<div class="progress big"><span style="width:${pr}%"></span></div><p class="muted small">${esc(k(pr))}% ${esc(t("books.done"))}</p>` : ""}
        ${note ? `<div class="bm-note"><b>${esc(t("books.myNotes"))}</b><p>${esc(note)}</p></div>` : ""}
        ${b.link && S.safeUrl(b.link) ? `<a class="btn primary" href="${esc(b.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-book-open"></i>${esc(t("books.more"))}</a>` : ""}
      </div></div>`;
    dlg.classList.add("open"); document.documentElement.classList.add("no-scroll");
    dlg.querySelector(".bm-x").focus();
  }
  function closeBook() {
    const dlg = document.querySelector(".book-modal.open");
    if (!dlg) return;
    dlg.classList.remove("open"); document.documentElement.classList.remove("no-scroll");
    if (lastFocus) lastFocus.focus();
  }

  // ------------------------------------------------------------------ reading corner
  function renderCorner(S) {
    const box = document.querySelector('[data-bind="readingCorner"]');
    if (!box || box.dataset.lang === S.lang) return; // keep what the visitor typed
    box.dataset.lang = S.lang;
    const t = S.t, esc = S.esc;
    box.innerHTML = `<div class="corner">
      <div class="corner-art" aria-hidden="true">${ART}</div>
      <form class="suggest" novalidate>
        <h2>📕 ${esc(t("books.suggestTitle"))}</h2>
        <p class="muted">${esc(t("books.suggestIntro"))}</p>
        <div class="f2">
          <label>${esc(t("books.f.title"))} *<input name="Book title" required maxlength="200"></label>
          <label>${esc(t("books.f.author"))}<input name="Author" maxlength="150"></label>
        </div>
        <div class="f2">
          <label>${esc(t("books.language"))}<select name="Language"><option value=""></option>${LANGS.map((l) => `<option>${esc(t("books.lang." + l))}</option>`).join("")}</select></label>
          <label>${esc(t("books.f.link"))}<input name="Link" type="url" placeholder="https://" maxlength="500"></label>
        </div>
        <label>${esc(t("books.f.why"))}<textarea name="Why" rows="3" maxlength="1500"></textarea></label>
        <label>${esc(t("books.f.pdf"))}<input name="attachment" type="file" accept=".pdf,application/pdf"></label>
        <p class="muted small">${esc(t("books.f.pdfNote"))}</p>
        <div class="f2">
          <label>${esc(t("books.f.name"))}<input name="name" maxlength="100"></label>
          <label>${esc(t("books.f.email"))}<input name="email" type="email" maxlength="150"></label>
        </div>
        <input type="text" name="_honey" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
        <button class="btn primary" type="submit"><i class="fa-solid fa-paper-plane"></i>${esc(t("books.f.send"))}</button>
        <p class="form-msg" role="status" aria-live="polite"></p>
      </form></div>`;
  }

  const ART = `<svg viewBox="0 0 320 300" xmlns="http://www.w3.org/2000/svg">
    <defs><radialGradient id="glow" cx="50%" cy="40%" r="60%"><stop offset="0" stop-color="#ffe2a3" stop-opacity=".85"/><stop offset="1" stop-color="#ffe2a3" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="170" cy="272" rx="150" ry="20" fill="#b5555a" opacity=".35"/><ellipse cx="170" cy="272" rx="118" ry="13" fill="#f9d8d5" opacity=".5"/>
    <circle cx="72" cy="92" r="70" fill="url(#glow)"/>
    <rect x="66" y="80" width="5" height="185" fill="#5b3a22"/><rect x="52" y="262" width="34" height="6" rx="3" fill="#5b3a22"/>
    <path d="M42 82 L96 82 L84 52 L54 52 Z" fill="#c8a25a" stroke="#8a6a2c" stroke-width="2"/>
    <path d="M150 140 q-10 -60 45 -62 h40 q52 2 46 62 z" fill="#467e5d"/><rect x="132" y="140" width="168" height="62" rx="20" fill="#3d6e51"/>
    <rect x="122" y="128" width="30" height="88" rx="14" fill="#2f5a42"/><rect x="282" y="128" width="30" height="88" rx="14" fill="#2f5a42"/>
    <rect x="150" y="196" width="134" height="22" rx="8" fill="#2f5a42"/><rect x="146" y="216" width="8" height="40" fill="#5b3a22"/><rect x="280" y="216" width="8" height="40" fill="#5b3a22"/>
    <rect x="178" y="122" width="44" height="34" rx="6" fill="#f3e3c3" transform="rotate(-8 200 139)"/><rect x="198" y="120" width="3" height="36" fill="#b5555a" transform="rotate(-8 200 139)"/>
    <rect x="18" y="200" width="44" height="6" rx="2" fill="#6b4a2f"/><rect x="36" y="206" width="6" height="58" fill="#6b4a2f"/>
    <rect x="22" y="186" width="22" height="14" rx="3" fill="#f9d8d5"/><path d="M44 190 q8 2 0 8" fill="none" stroke="#f9d8d5" stroke-width="3"/>
    <path d="M30 180 q-4 -8 2 -14 M36 180 q4 -8 -2 -14" stroke="#c9b9a6" stroke-width="2" fill="none" opacity=".8"/>
    <rect x="47" y="192" width="14" height="8" fill="#7b2d34"/><rect x="45" y="186" width="16" height="6" fill="#2b3f63"/>
  </svg>`;

  // ------------------------------------------------------------------ events
  document.addEventListener("click", (e) => {
    const bk = e.target.closest("[data-book]");
    if (bk) { lastFocus = bk; openBook(Number(bk.dataset.book)); return; }
    if (e.target.closest("[data-close]")) { closeBook(); return; }
    const f = e.target.closest("[data-f]");
    if (f) { state[f.dataset.f] = f.dataset.v; render(); }
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeBook(); });
  document.addEventListener("input", (e) => {
    if (!e.target.matches("[data-lib-q]")) return;
    state.q = e.target.value; const pos = e.target.selectionStart; render();
    const el = document.querySelector("[data-lib-q]"); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (_) {} }
  });
  document.addEventListener("submit", (e) => {
    const form = e.target.closest("form.suggest");
    if (!form) return;
    e.preventDefault();
    const S = window.SITE, t = S.t, msg = form.querySelector(".form-msg"), btn = form.querySelector("button[type=submit]");
    if (form._honey.value) return;
    if (!form["Book title"].value.trim()) { msg.className = "form-msg err"; msg.textContent = t("books.f.needTitle"); form["Book title"].focus(); return; }
    const file = form.attachment.files[0];
    if (file && file.size > 9.5 * 1024 * 1024) { msg.className = "form-msg err"; msg.textContent = t("books.f.tooBig"); return; }
    const to = (S.data.profile && (S.data.profile.bookEmail || S.data.profile.email2 || S.data.profile.email)) || "";
    const fd = new FormData(form);
    if (!file) fd.delete("attachment");
    fd.append("_subject", "📕 Book suggestion: " + form["Book title"].value.trim().slice(0, 80));
    fd.append("_template", "table"); fd.append("_captcha", "false");
    btn.disabled = true; msg.className = "form-msg"; msg.textContent = t("books.f.sending");
    fetch("https://formsubmit.co/ajax/" + encodeURIComponent(to), { method: "POST", headers: { Accept: "application/json" }, body: fd })
      .then((r) => r.json().catch(() => ({})).then((j) => { if (!r.ok || String(j.success) === "false") throw new Error(j.message || r.status); }))
      .then(() => { form.reset(); msg.className = "form-msg ok"; msg.textContent = t("books.f.thanks"); })
      .catch(() => {
        const body = ["Book title", "Author", "Language", "Link", "Why", "name", "email"].map((n) => `${n}: ${form[n] ? form[n].value : ""}`).join("\n");
        msg.className = "form-msg err";
        msg.innerHTML = `${S.esc(t("books.f.failed"))} <a href="mailto:${S.esc(to)}?subject=${encodeURIComponent("Book suggestion")}&body=${encodeURIComponent(body)}">${S.esc(t("books.f.byEmail"))}</a>`;
      })
      .finally(() => { btn.disabled = false; });
  });
  document.addEventListener("site:render", render);
})();

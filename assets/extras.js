/* Renders the "For students", "Talks & awards" and "Model demos" pages from data/content.json. */
(function () {
  "use strict";
  const S = () => window.SITE;
  const bind = (k) => document.querySelector(`[data-bind="${k}"]`);
  const PAGE = document.body.dataset.page;
  const qs = () => (new URLSearchParams(location.search).has("lang") ? "?lang=" + S().lang : "");

  // Text from the admin page: blank lines separate paragraphs, lines starting with "-" or "•" become a list,
  // lines starting with "1." become a numbered list.
  function prose(text) {
    const { esc } = S();
    const lines = String(text || "").replace(/\r/g, "").split("\n");
    let html = "", list = null;
    const close = () => { if (list) { html += `</${list}>`; list = null; } };
    let para = [];
    const flush = () => { if (para.length) { html += `<p>${para.map(esc).join("<br>")}</p>`; para = []; } };
    for (const raw of lines) {
      const l = raw.trim();
      const ul = l.match(/^[-•*]\s+(.*)$/), ol = l.match(/^\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        flush();
        const kind = ul ? "ul" : "ol";
        if (list !== kind) { close(); html += `<${kind}>`; list = kind; }
        html += `<li>${esc((ul || ol)[1])}</li>`;
      } else if (!l) { flush(); close(); } else { close(); para.push(l); }
    }
    flush(); close();
    return html;
  }
  const soon = (msg, icon) => `<div class="empty soon"><i class="${icon || "fa-regular fa-clock"}"></i> ${S().esc(msg)}</div>`;

  // ------------------------------------------------------------------ students
  function students() {
    const box = bind("students"); if (!box) return;
    const { data, t, tr, esc, safeUrl } = S();
    const info = (data.students && typeof data.students === "object") ? data.students : {};
    const topics = data.studentTopics || [];
    const email = data.profile.email;
    const mail = email ? `mailto:${email}?subject=${encodeURIComponent(t("stu.mailSubject"))}` : "";
    let html = "";
    const intro = tr(info.intro);
    if (intro) html += `<div class="stu-intro">${prose(intro)}</div>`;

    html += `<h2>${esc(t("stu.topics"))}</h2>`;
    if (!topics.length) html += soon(t("stu.topicsSoon"), "fa-solid fa-lightbulb");
    else html += `<div class="topic-grid">` + topics.map((x) => {
      const st = ["open", "taken", "soon"].includes(x.status) ? x.status : "open";
      const lv = x.level && t("stu.level." + x.level) ? t("stu.level." + x.level) : "";
      const link = safeUrl(x.link);
      return `<article class="topic ${st}">
        <div class="topic-top">${lv ? `<span class="badge">${esc(lv)}</span>` : ""}<span class="badge ${st === "open" ? "oa" : "rev"}">${esc(t("stu.status." + st))}</span></div>
        <h3>${esc(tr(x.title))}</h3>
        ${tr(x.desc) ? `<div class="prose">${prose(tr(x.desc))}</div>` : ""}
        ${x.skills ? `<p class="small"><b>${esc(t("stu.skills"))}:</b> ${esc(x.skills)}</p>` : ""}
        ${link ? `<a class="small" href="${esc(link)}" target="_blank" rel="noopener">${esc(t("stu.more"))} →</a>` : ""}
      </article>`;
    }).join("") + `</div>`;

    html += `<div class="grid-2 mt">
      <div class="card"><h3 class="card-h"><i class="fa-solid fa-star"></i>${esc(t("stu.lookFor"))}</h3>${tr(info.lookFor) ? `<div class="prose">${prose(tr(info.lookFor))}</div>` : `<p class="muted">${esc(t("stu.soon"))}</p>`}</div>
      <div class="card"><h3 class="card-h"><i class="fa-solid fa-paper-plane"></i>${esc(t("stu.apply"))}</h3>${tr(info.apply) ? `<div class="prose">${prose(tr(info.apply))}</div>` : `<p class="muted">${esc(t("stu.soon"))}</p>`}</div>
    </div>`;

    const booking = safeUrl(info.booking);
    html += `<div class="card office mt"><div><h3 class="card-h"><i class="fa-regular fa-clock"></i>${esc(t("stu.office"))}</h3>
      ${tr(info.officeHours) ? `<div class="prose">${prose(tr(info.officeHours))}</div>` : `<p class="muted">${esc(t("stu.soon"))}</p>`}
      ${info.room ? `<p class="small"><i class="fa-solid fa-door-open"></i> ${esc(t("stu.room"))}: ${esc(info.room)}</p>` : ""}</div>
      <div class="office-acts">${mail ? `<a class="btn primary" href="${esc(mail)}"><i class="fa-solid fa-envelope"></i>${esc(t("stu.write"))}</a>` : ""}
      ${booking ? `<a class="btn" href="${esc(booking)}" target="_blank" rel="noopener"><i class="fa-regular fa-calendar-check"></i>${esc(t("stu.book"))}</a>` : ""}</div></div>`;

    const q = qs();
    html += `<h2 class="mt">${esc(t("stu.links"))}</h2><div class="quick-links">
      <a href="teaching.html${q}#materials"><i class="fa-solid fa-folder-open"></i>${esc(t("stu.materials"))}</a>
      <a href="teaching.html${q}#supervision"><i class="fa-solid fa-user-graduate"></i>${esc(t("stu.supervised"))}</a>
      <a href="projects.html${q}#datasets"><i class="fa-solid fa-database"></i>${esc(t("stu.datasets"))}</a>
      <a href="publications.html${q}"><i class="fa-solid fa-book"></i>${esc(t("stu.pubs"))}</a></div>`;
    box.innerHTML = html;
  }

  // ------------------------------------------------------------------ talks & awards
  const TALK_ICON = { invited: "fa-solid fa-microphone-lines", keynote: "fa-solid fa-star", oral: "fa-solid fa-person-chalkboard", poster: "fa-solid fa-image", seminar: "fa-solid fa-users", workshop: "fa-solid fa-screwdriver-wrench", panel: "fa-solid fa-people-group", other: "fa-solid fa-comment" };
  function talks() {
    const box = bind("talks"); if (!box) return;
    const { data, t, tr, esc, safeUrl, kuNum, fmtDate } = S();
    const list = [...(data.talks || [])].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const grants = [...(data.grants || [])].sort((a, b) => String(b.year || "").localeCompare(String(a.year || "")));
    const awards = (data.certificates || []).filter((c) => c.category === "award").sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
    const q = qs();
    let html = `<div class="tk-stats">
      <a href="#talks" class="stat"><b>${esc(kuNum(list.length))}</b><span>${esc(t("tk.nTalks"))}</span></a>
      <a href="#awards" class="stat"><b>${esc(kuNum(awards.length))}</b><span>${esc(t("tk.nAwards"))}</span></a>
      <a href="#grants" class="stat"><b>${esc(kuNum(grants.length))}</b><span>${esc(t("tk.nGrants"))}</span></a></div>`;

    html += `<h2 id="talks">${esc(t("tk.talks"))}</h2>`;
    if (!list.length) html += soon(t("tk.soon"), "fa-solid fa-microphone-lines");
    else {
      let year = null;
      html += `<div class="talk-list">`;
      list.forEach((x) => {
        const y = String(x.date || "").slice(0, 4);
        if (y && y !== year) { year = y; html += `<div class="year-h">${esc(kuNum(y))}</div>`; }
        const ty = TALK_ICON[x.type] ? x.type : "other";
        const acts = [];
        const slides = safeUrl(x.slides) || safeUrl(x.slidesLink);
        if (slides) acts.push(`<a class="btn primary" href="${esc(slides)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-powerpoint"></i>${esc(t("tk.slides"))}</a>`);
        if (safeUrl(x.video)) acts.push(`<a class="btn" href="${esc(x.video)}" target="_blank" rel="noopener"><i class="fa-brands fa-youtube"></i>${esc(t("tk.video"))}</a>`);
        const paper = x.paper && (data.publications || []).find((p) => p.id === x.paper);
        if (paper && window.PaperPage && window.PaperPage.hasPage(paper)) acts.push(`<a class="btn" href="${esc(window.PaperPage.fileName(paper))}"><i class="fa-solid fa-file-lines"></i>${esc(t("tk.paper"))}</a>`);
        if (safeUrl(x.link)) acts.push(`<a class="btn" href="${esc(x.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>${esc(t("tk.event"))}</a>`);
        html += `<article class="talk"><div class="talk-ic ${ty}"><i class="${TALK_ICON[ty]}"></i></div><div class="talk-body">
          <div class="talk-meta"><span class="badge">${esc(t("tk.type." + ty))}</span>${x.date ? `<span>${fmtDate(x.date)}</span>` : ""}${x.place ? `<span><i class="fa-solid fa-location-dot"></i> ${esc(x.place)}</span>` : ""}</div>
          <h3>${esc(tr(x.title))}</h3>${x.event ? `<p class="talk-event">${esc(x.event)}</p>` : ""}
          ${tr(x.desc) ? `<div class="prose small muted">${prose(tr(x.desc))}</div>` : ""}
          ${acts.length ? `<div class="pub-actions talk-acts">${acts.join("")}</div>` : ""}</div></article>`;
      });
      html += `</div>`;
    }

    html += `<h2 class="mt" id="awards">${esc(t("tk.awards"))}</h2>`;
    if (!awards.length) html += soon(t("tk.awardsSoon"), "fa-solid fa-trophy");
    else html += `<div class="award-grid">` + awards.map((c) => `<div class="award"><i class="fa-solid fa-trophy"></i><div><b>${esc(tr(c.title))}</b>
        <div class="muted small">${esc(tr(c.issuer))}${c.issuer && c.date ? " · " : ""}${fmtDate(c.date)}</div>
        ${c.file && safeUrl(c.file) ? `<a class="small" href="${esc(c.file)}" target="_blank" rel="noopener">${esc(t("certs.view"))} →</a>` : ""}</div></div>`).join("") + `</div>
      <div class="more-row"><a class="btn more-link" href="certificates.html${q}">${esc(t("tk.allCerts"))} <i class="fa-solid fa-arrow-right flip"></i></a></div>`;

    html += `<h2 class="mt" id="grants">${esc(t("tk.grants"))}</h2>`;
    if (!grants.length) html += soon(t("tk.grantsSoon"), "fa-solid fa-hand-holding-dollar");
    else html += `<ul class="plain grant-list">` + grants.map((g) => `<li><b>${esc(tr(g.title))}</b>${safeUrl(g.link) ? ` <a href="${esc(g.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i></a>` : ""}
        <div class="muted small">${[g.funder && esc(g.funder), tr(g.role) && esc(tr(g.role)), g.year && esc(kuNum(g.year))].filter(Boolean).join(" · ")}</div>
        ${tr(g.note) ? `<div class="small">${esc(tr(g.note))}</div>` : ""}</li>`).join("") + `</ul>`;
    box.innerHTML = html;
  }

  // ------------------------------------------------------------------ model demos
  // Hugging Face Space page -> its embeddable address (https://owner-name.hf.space).
  function embedUrl(u) {
    u = String(u || "").trim();
    let m = u.match(/^https?:\/\/huggingface\.co\/spaces\/([^/?#]+)\/([^/?#]+)/i);
    if (m) return `https://${(m[1] + "-" + m[2]).toLowerCase().replace(/[._]/g, "-")}.hf.space`;
    if (/^https:\/\/[a-z0-9-]+\.hf\.space(\/|$)/i.test(u) || /^https:\/\/[a-z0-9]+\.gradio\.live(\/|$)/i.test(u)) return u;
    if (/^https:\/\/[a-z0-9-]+\.streamlit\.app(\/|$)/i.test(u)) return u + (u.includes("?") ? "&" : "?") + "embed=true";
    return "";
  }
  function demos() {
    const box = bind("demos"); if (!box) return;
    const { data, t, tr, esc, safeUrl } = S();
    const list = data.demos || [];
    let html = `<p class="demo-note"><i class="fa-solid fa-circle-info"></i> ${esc(t("dm.note"))}</p>`;
    if (!list.length) { box.innerHTML = html + soon(t("dm.soon"), "fa-solid fa-flask-vial"); return; }
    html += `<div class="demo-grid">` + list.map((x, i) => {
      const live = x.status !== "soon" && safeUrl(x.space);
      const emb = live ? embedUrl(x.space) : "";
      const paper = x.paper && (data.publications || []).find((p) => p.id === x.paper);
      const acts = [];
      if (emb) acts.push(`<button class="btn primary" data-demo="${i}"><i class="fa-solid fa-play"></i>${esc(t("dm.try"))}</button>`);
      if (live) acts.push(`<a class="btn${emb ? "" : " primary"}" href="${esc(x.space)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>${esc(t("dm.open"))}</a>`);
      if (safeUrl(x.github)) acts.push(`<a class="btn" href="${esc(x.github)}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>${esc(t("dm.code"))}</a>`);
      if (paper && window.PaperPage && window.PaperPage.hasPage(paper)) acts.push(`<a class="btn" href="${esc(window.PaperPage.fileName(paper))}"><i class="fa-solid fa-file-lines"></i>${esc(t("dm.paper"))}</a>`);
      if (safeUrl(x.dataset)) acts.push(`<a class="btn" href="${esc(x.dataset)}" target="_blank" rel="noopener"><i class="fa-solid fa-database"></i>${esc(t("dm.dataset"))}</a>`);
      const tags = String(x.tags || "").split(/[,;]/).map((s) => s.trim()).filter(Boolean);
      const img = safeUrl(x.image);
      return `<article class="demo">
        <div class="demo-img">${img ? `<img src="${esc(img)}" alt="" loading="lazy">` : `<i class="fa-solid fa-brain"></i>`}
          <span class="badge ${live ? "oa" : "rev"}">${esc(live ? t("dm.live") : t("dm.soonBadge"))}</span></div>
        <div class="demo-body"><h3>${esc(tr(x.title))}</h3>
          ${tags.length ? `<div class="chips">${tags.map((g) => `<span class="chip">${esc(g)}</span>`).join("")}</div>` : ""}
          ${tr(x.desc) ? `<div class="prose small">${prose(tr(x.desc))}</div>` : ""}
          ${acts.length ? `<div class="pub-actions demo-acts">${acts.join("")}</div>` : ""}</div></article>`;
    }).join("") + `</div>`;
    box.innerHTML = html;
  }
  function openDemo(i) {
    const { data, t, tr, esc } = S();
    const x = (data.demos || [])[i]; if (!x) return;
    const src = embedUrl(x.space); if (!src) return;
    closeDemo();
    const wrap = document.createElement("div");
    wrap.className = "demo-modal"; wrap.setAttribute("role", "dialog"); wrap.setAttribute("aria-modal", "true"); wrap.setAttribute("aria-label", tr(x.title));
    wrap.innerHTML = `<div class="demo-box"><div class="demo-head"><b>${esc(tr(x.title))}</b><span class="muted small">${esc(t("dm.wake"))}</span>
        <a class="btn" href="${esc(x.space)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i><span>${esc(t("dm.open"))}</span></a>
        <button class="btn" data-demo-close aria-label="${esc(t("dm.close"))}"><i class="fa-solid fa-xmark"></i></button></div>
      <iframe src="${esc(src)}" title="${esc(tr(x.title))}" allow="clipboard-write; camera; microphone" loading="eager"></iframe></div>`;
    document.body.appendChild(wrap); document.body.classList.add("modal-open");
    wrap.querySelector("[data-demo-close]").focus();
  }
  function closeDemo() { const m = document.querySelector(".demo-modal"); if (m) { m.remove(); document.body.classList.remove("modal-open"); } }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-demo]"); if (b) { openDemo(+b.dataset.demo); return; }
    if (e.target.closest("[data-demo-close]") || e.target.classList.contains("demo-modal")) closeDemo();
  });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeDemo(); });

  const R = { students, talks, demos };
  window.EXTRAS = { prose, soon, R };
  document.addEventListener("site:render", () => { if (R[PAGE]) R[PAGE](); });
})();

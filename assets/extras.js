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

  const R = { students };
  window.EXTRAS = { prose, soon, R };
  document.addEventListener("site:render", () => { if (R[PAGE]) R[PAGE](); });
})();

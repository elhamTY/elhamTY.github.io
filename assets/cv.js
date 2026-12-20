/* Printable CV built from data/content.json in English, Turkish or Kurdish. Use the browser's
   "Print / Save as PDF" to download it. */
(function () {
  "use strict";
  const LANGS = ["en", "tr", "ku"];
  let lang = (function () {
    const u = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(u)) return u;
    try { const s = localStorage.getItem("lang"); if (LANGS.includes(s)) return s; } catch (e) {}
    return "en";
  })();
  let data = null;
  const $ = (s) => document.querySelector(s);
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tr = (v) => (v && typeof v === "object" ? (v[lang] || v.en || "") : (v || ""));
  const get = (o, p) => p.split(".").reduce((x, k) => (x ? x[k] : undefined), o);
  const t = (p) => get(I18N[lang], p) ?? get(I18N.en, p) ?? "";
  const kuNum = (s) => (lang === "ku" ? String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(s));
  const safeUrl = (u) => { u = String(u || "").trim(); return /^(https?:\/\/|mailto:)/i.test(u) || /^(files|img)\//.test(u) ? u : ""; };
  const span = (a, b) => kuNum(a && b && a !== b ? `${a} – ${b === "present" ? t("present") : b}` : (a || b || ""));
  const hl = (a) => esc(a).replace(/(Elham(?:\s+T\.)?(?:\s+Tahsin)?\s+Yasin)/gi, "<strong>$1</strong>");

  function pubLine(p) {
    let s = `${p.authors ? hl(p.authors) + ". " : ""}(${esc(p.year)}). ${esc(p.title)}.`;
    const v = [p.venue, p.details].filter(Boolean).join(", ");
    if (v) s += ` <em>${esc(v)}</em>.`;
    if (p.doi) s += ` <a href="https://doi.org/${esc(p.doi)}">doi:${esc(p.doi)}</a>`;
    if (p.index) s += ` <span class="idx">[${esc(p.index)}]</span>`;
    return `<li>${s}</li>`;
  }
  const sec = (title, body) => (body ? `<h2>${esc(title)}</h2>${body}` : "");
  const rows = (list, fn) => list.map(fn).join("");

  function render() {
    document.documentElement.lang = lang === "ku" ? "ckb" : lang;
    document.documentElement.dir = lang === "ku" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("lang-ku", lang === "ku");
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll(".bar [data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    $("[data-back]").href = "./?lang=" + lang;
    if (!data) return;
    const p = data.profile, name = lang === "ku" ? (p.nameKu || p.name) : p.name;
    document.title = "CV – " + name;
    const contact = [
      p.email && `<span><i class="fa-solid fa-envelope"></i><a href="mailto:${esc(p.email)}">${esc(p.email)}</a></span>`,
      p.email2 && `<span><i class="fa-solid fa-envelope"></i><a href="mailto:${esc(p.email2)}">${esc(p.email2)}</a></span>`,
      p.phone && `<span><i class="fa-solid fa-phone"></i>${esc(p.phone)}</span>`,
      `<span><i class="fa-solid fa-globe"></i><a href="https://elhamty.github.io/">elhamty.github.io</a></span>`,
    ].filter(Boolean).join("");
    const ids = (data.ids || []).filter((i) => i.value && /orcid|scholar|scopus|wos|yok|openalex|trdizin|researchgate/.test(i.type))
      .map((i) => `<div><b>${esc(i.label)}:</b> ${safeUrl(i.url) ? `<a href="${esc(i.url)}">${esc(i.value)}</a>` : esc(i.value)}</div>`).join("");

    const pubs = data.publications || [];
    const groups = ["article", "conference", "chapter", "patent", "thesis"].map((ty) => {
      const l = pubs.filter((x) => x.type === ty && x.status !== "review").sort((a, b) => b.year - a.year);
      return l.length ? `<h3>${esc(t("pubs." + ty))} (${kuNum(l.length)})</h3><ol class="pubs">${l.map(pubLine).join("")}</ol>` : "";
    }).join("");
    const rev = pubs.filter((x) => x.status === "review");
    const revHtml = rev.length ? `<h3>${esc(t("pubs.review"))} (${kuNum(rev.length)})</h3><ol class="pubs">${rev.map(pubLine).join("")}</ol>` : "";
    const cm = (data.citationMetrics || []).find((r) => /scholar/i.test(r.db));
    const metricLine = cm ? `<p style="margin:2px 0 4px;font-size:10pt">Google Scholar: ${esc(t("metricsCols")[2])} ${kuNum(cm.cites)} · h-index ${kuNum(cm.h)} · i10-index ${kuNum(cm.i10)}${data.metrics && data.metrics.asOf ? ` <span class="idx">(${esc(t("asOf"))} ${kuNum(data.metrics.asOf)})</span>` : ""}</p>` : "";

    const certs = (data.certificates || []).filter((c) => ["award", "training", "language"].includes(c.category))
      .sort((a, b) => (a.category === "award" ? -1 : 0) - (b.category === "award" ? -1 : 0) || String(b.date).localeCompare(String(a.date)));

    $("#cv").innerHTML = `
      <header class="cv"><div>
        <h1>${lang === "tr" ? "" : esc(tr(p.prefix)) + " "}${esc(name)}</h1>
        <div class="ttl">${esc(tr(p.title))}</div>
        <div class="aff">${esc([tr(p.department), tr(p.faculty), tr(p.university), tr(p.location)].filter(Boolean).join(" · "))}</div>
        <div class="contact">${contact}</div></div>
        ${p.photo && safeUrl(p.photo) ? `<img src="${esc(p.photo)}" alt="">` : ""}</header>
      ${sec(t("cv.ids"), ids ? `<div class="ids">${ids}</div>` : "")}
      ${sec(t("researchInterests"), (data.research || []).length ? `<p style="margin:0">${esc((data.research || []).map((r) => tr(r.title)).join(" · "))}</p>` : "")}
      ${sec(t("education"), rows(data.education || [], (e) => `<div class="row"><div class="when">${esc(kuNum(e.year))}</div><div><b>${esc(tr(e.degree))}</b>${esc(tr(e.org))}${e.place ? ", " + esc(tr(e.place)) : ""}<div class="s">${esc(tr(e.details))}</div></div></div>`))}
      ${sec(t("experience"), rows(data.experience || [], (e) => `<div class="row"><div class="when">${esc(span(e.start, e.end))}</div><div><b>${esc(tr(e.role))}</b>${esc(tr(e.org))}${e.place ? ", " + esc(tr(e.place)) : ""}<div class="s">${esc(tr(e.desc))}</div></div></div>`))}
      ${sec(t("nav.publications"), metricLine + groups + revHtml)}
      ${sec(t("projects"), rows(data.projects || [], (x) => `<div class="row"><div class="when">${esc(x.period || "")}</div><div><b>${esc(tr(x.title))}</b><div class="s">${esc([tr(x.funder), x.number, tr(x.role)].filter(Boolean).join(" · "))}</div></div></div>`))}
      ${sec(t("tk.talks"), (data.talks || []).length ? rows([...data.talks].sort((a, b) => String(b.date || "").localeCompare(String(a.date || ""))), (x) => `<div class="row"><div class="when">${esc(kuNum(String(x.date || "").slice(0, 7)))}</div><div><b>${esc(tr(x.title))}</b><div class="s">${esc([t("tk.type." + (x.type || "other")), x.event, x.place].filter(Boolean).join(" · "))}</div></div></div>`) : "")}
      ${sec(t("tk.grants"), (data.grants || []).length ? `<ul class="flat">${rows(data.grants, (g) => `<li><b>${esc(tr(g.title))}</b>${g.funder ? " — " + esc(g.funder) : ""}${g.year ? ` (${esc(kuNum(g.year))})` : ""}</li>`)}</ul>` : "")}
      ${sec(t("supervision.title"), rows(data.supervision || [], (x) => `<div class="row"><div class="when">${esc(kuNum(x.period || ""))}</div><div><b>${esc(tr(x.title))}</b><div class="s">${esc([x.program, tr(x.role), x.status ? t("supervision." + x.status) : ""].filter(Boolean).join(" · "))}</div></div></div>`))}
      ${sec(t("teaching"), (data.teaching || []).length ? `<ul class="flat">${rows(data.teaching, (c) => `<li><b>${esc(tr(c.name))}</b>${c.code ? ` (${esc(c.code)})` : ""} — ${esc([tr(c.department), tr(c.org), tr(c.semester), tr(c.language)].filter(Boolean).join(", "))}</li>`)}</ul>` : "")}
      ${sec(t("software"), (data.software || []).length ? `<ul class="flat">${rows(data.software, (s) => `<li><b>${esc(tr(s.name))}</b> — ${esc(tr(s.desc))}</li>`)}</ul>` : "")}
      ${sec(t("datasets"), (data.datasets || []).length ? `<ul class="flat">${rows(data.datasets, (d) => `<li><b>${esc(tr(d.name))}</b>${d.doi ? ` — doi:${esc(d.doi)}` : ""}</li>`)}</ul>` : "")}
      ${sec(t("service"), (data.service || []).length ? `<ul class="flat">${rows(data.service, (s) => `<li><b>${esc(tr(s.role))}</b> — ${esc(tr(s.org))} (${esc(kuNum(s.period))})</li>`)}</ul>` : "")}
      ${sec(t("cv.awards"), certs.length ? `<ul class="flat">${rows(certs, (c) => `<li>${esc(tr(c.title))}${c.issuer ? " — " + esc(tr(c.issuer)) : ""}${c.date ? ` (${esc(kuNum(String(c.date).slice(0, 4)))})` : ""}</li>`)}</ul>` : "")}
      ${sec(t("languages"), (data.languages || []).length ? `<ul class="flat">${rows(data.languages, (l) => `<li><b>${esc(tr(l.name))}</b> — ${esc(tr(l.level))}${l.cert ? " · " + esc(l.cert) : ""}</li>`)}</ul>` : "")}
      ${sec(t("skills"), (data.skills || []).length ? `<p style="margin:0">${esc(data.skills.join(" · "))}</p>` : "")}
      <div class="foot">${esc(t("cv.generated"))} https://elhamty.github.io · ${esc(t("updated"))}: ${esc(kuNum((data.meta && data.meta.updated) || ""))}</div>`;
    document.body.dataset.ready = lang;
  }

  document.addEventListener("click", (e) => {
    const b = e.target.closest(".bar [data-lang]");
    if (!b) return;
    lang = b.dataset.lang;
    try { localStorage.setItem("lang", lang); history.replaceState(null, "", "?lang=" + lang); } catch (_) {}
    render();
  });
  const pdfLink = () => { const a = document.querySelector("[data-pdf]"); if (a) a.href = `files/cv/Elham-Tahsin-Yasin-CV-${lang.toUpperCase()}.pdf`; };
  document.addEventListener("click", () => setTimeout(pdfLink, 0));
  pdfLink();
  render();
  fetch("data/content.json?v=" + Date.now(), { cache: "no-store" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => {
      data = d; render();
      const code = String((d.profile && d.profile.goatcounter) || "").trim().toLowerCase();
      if (/^[a-z0-9-]{2,40}$/.test(code)) { const s = document.createElement("script"); s.async = true; s.src = "https://gc.zgo.at/count.js"; s.dataset.goatcounter = `https://${code}.goatcounter.com/count`; document.body.appendChild(s); }
    })
    .catch((err) => { $("#cv").textContent = "Could not load data/content.json (" + err.message + ")."; });
})();

/* Renders the academic profile from data/content.json in English, Turkish or Kurdish (Sorani). */
(function () {
  "use strict";
  const LANGS = ["en", "tr", "ku"];
  let lang = pickLang();
  let data = null;
  let oa = null; // data/openalex.json, refreshed every week by a GitHub Action
  const normDoi = (d) => String(d || "").toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim();
  const citedBy = (p) => (oa && oa.works && p.doi ? oa.works[normDoi(p.doi)] : undefined);
  const URLQ = new URLSearchParams(location.search);
  const state = { pubTab: URLQ.get("type") || "all", q: URLQ.get("q") || "", topic: URLQ.get("topic") || "", year: URLQ.get("year") || "", idx: URLQ.get("idx") || "", oaOnly: URLQ.get("oa") === "1", sort: URLQ.get("sort") || "newest" };

  function pickLang() {
    const u = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(u)) return u;
    try { const s = localStorage.getItem("lang"); if (LANGS.includes(s)) return s; } catch (e) {}
    const n = (navigator.language || "en").toLowerCase();
    if (n.startsWith("tr")) return "tr";
    if (n.startsWith("ckb") || n.startsWith("ku")) return "ku";
    return "en";
  }
  const $ = (s, r = document) => r.querySelector(s);
  const bind = (k) => $(`[data-bind="${k}"]`);
  const set = (k, html) => { const el = bind(k); if (el) el.innerHTML = html; return el; };
  const PAGE = document.body.dataset.page || "home";
  const HOME = PAGE === "home";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tr = (v) => (v && typeof v === "object" ? (v[lang] || v.en || "") : (v || ""));
  const t = (path) => path.split(".").reduce((o, k) => (o ? o[k] : undefined), I18N[lang]) ?? path.split(".").reduce((o, k) => (o ? o[k] : undefined), I18N.en) ?? "";
  const safeUrl = (u) => { u = String(u || "").trim(); return /^(https?:\/\/|mailto:|tel:)/i.test(u) || /^(files|img)\//.test(u) ? u : ""; };
  const kuNum = (s) => lang === "ku" ? String(s).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[d]) : String(s);

  const MONTHS = {
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    tr: ["Oca", "Şub", "Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl", "Eki", "Kas", "Ara"],
    ku: ["کانوونی دووەم", "شوبات", "ئازار", "نیسان", "ئایار", "حوزەیران", "تەممووز", "ئاب", "ئەیلوول", "تشرینی یەکەم", "تشرینی دووەم", "کانوونی یەکەم"],
  };
  function fmtDate(d) {
    if (!d) return "";
    const m = String(d).match(/^(\d{4})(?:-(\d{2}))?(?:-(\d{2}))?/);
    if (!m) return esc(d);
    const parts = [];
    if (m[3]) parts.push(String(+m[3]));
    if (m[2]) parts.push(MONTHS[lang][+m[2] - 1]);
    parts.push(m[1]);
    return kuNum(parts.join(" "));
  }

  // ---------------------------------------------------------------- static text
  function applyStatic() {
    document.documentElement.lang = lang === "ku" ? "ckb" : lang;
    document.documentElement.classList.toggle("lang-ku", lang === "ku");
    document.documentElement.dir = lang === "ku" ? "rtl" : "ltr";
    document.querySelectorAll("[data-t]").forEach((el) => (el.textContent = t(el.dataset.t)));
    document.querySelectorAll(".lang button").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
    const nav = $(".nav");
    const q = new URLSearchParams(location.search).has("lang") ? "?lang=" + lang : "";
    const cur = (k) => (k === PAGE ? ' class="active" aria-current="page"' : "");
    const link = (k) => `<a href="${["about", "contact"].includes(k) ? (HOME ? `#${k}` : `index.html${q}#${k}`) : `${k}.html${q}`}"${cur(k)}>${esc(t("nav." + k))}</a>`;
    const group = (label, items) => {
      const on = items.some(([k]) => k === PAGE);
      return `<div class="nav-dd"><span class="dd-head" aria-hidden="true">${esc(label)}</span><button class="dd-btn${on ? " active" : ""}" aria-expanded="false" aria-haspopup="true">${esc(label)} <i class="fa-solid fa-chevron-down" style="font-size:.7em"></i></button>
        <div class="dd-menu">${items.map(([k, ic, lab]) => `<a href="${k}.html${q}"${cur(k)}><i class="${ic}"></i>${esc(lab || t("dd." + k) || t("nav." + k))}</a>`).join("")}</div></div>`;
    };
    const RESEARCH = [["citations", "fa-solid fa-chart-pie"], ["coauthors", "fa-solid fa-circle-nodes"], ["projects", "fa-solid fa-diagram-project"], ["demos", "fa-solid fa-flask-vial"], ["talks", "fa-solid fa-microphone-lines"]];
    const TEACH = [["teaching", "fa-solid fa-chalkboard-user"], ["students", "fa-solid fa-user-graduate"]];
    const PERSONAL = [["books", "fa-solid fa-book", t("nav.books")], ["art", "fa-solid fa-palette", t("nav.art")], ["music", "fa-solid fa-record-vinyl", t("nav.music")], ["travel", "fa-solid fa-earth-europe", t("nav.travel")]];
    nav.innerHTML = link("about") + link("publications") + group(t("navGroup.research"), RESEARCH) + group(t("navGroup.teaching"), TEACH) +
      link("experience") + link("certificates") + group(t("personal"), PERSONAL) + link("contact");
    if (bind("pubSearch")) bind("pubSearch").placeholder = t("pubs.search");
    if (!HOME) document.title = `${t("pages." + PAGE)} – ${(data && data.profile.name) || "Elham Tahsin Yasin"}`;
    const hasLang = new URLSearchParams(location.search).has("lang");
    const can = document.querySelector('link[rel="canonical"]');
    if (can) can.href = "https://elhamty.github.io/" + (HOME ? "" : PAGE + ".html") + (hasLang ? "?lang=" + lang : "");
  }

  // ---------------------------------------------------------------- hero
  const ID_ICON = { orcid: "ai ai-orcid", scholar: "ai ai-google-scholar", scopus: "ai ai-scopus", wos: "ai ai-clarivate", researchgate: "ai ai-researchgate",
    linkedin: "fa-brands fa-linkedin", academia: "ai ai-academia", university: "fa-solid fa-building-columns", yok: "fa-solid fa-graduation-cap",
    pubmed: "ai ai-pubmed", openalex: "fa-solid fa-book-open", trdizin: "fa-solid fa-book", dergipark: "fa-solid fa-newspaper", other: "fa-solid fa-link" };

  // Your own uploaded CV wins; otherwise the PDF that the GitHub Action builds from this site's content.
  const cvHref = () => (data.profile.cv && safeUrl(data.profile.cv) ? data.profile.cv : `files/cv/Elham-Tahsin-Yasin-CV-${lang.toUpperCase()}.pdf`);

  function renderHero() {
    const p = data.profile;
    bind("brand").textContent = (lang === "ku" ? (p.nameKu || p.name) : p.name);
    if (!bind("eyebrow")) return;
    bind("eyebrow").textContent = `${tr(p.title)} · ${tr(p.department)}`;
    bind("name").textContent = (lang === "ku" ? (p.nameKu || p.name) : p.name);
    bind("nameAlt").textContent = lang === "ku" ? p.name : "";
    bind("affil").textContent = [tr(p.faculty), tr(p.university), tr(p.location)].filter(Boolean).join(" · ");
    const img = $(".photo");
    if (p.photo && safeUrl(p.photo) && img.getAttribute("src") !== p.photo) img.src = p.photo;
    const cl = [];
    if (p.email) cl.push(`<a href="mailto:${esc(p.email)}"><i class="fa-solid fa-envelope"></i>${esc(p.email)}</a>`);
    cl.push(`<a class="cv-btn" href="${esc(cvHref())}" target="_blank" rel="noopener"><i class="fa-solid fa-file-arrow-down"></i>${esc(t("contact.cv"))}</a>`);
    bind("contactLine").innerHTML = cl.join("");
    bind("ids").innerHTML = (data.ids || []).filter((i) => safeUrl(i.url) || i.value).map((i) => {
      const inner = `<i class="${ID_ICON[i.type] || ID_ICON.other}"></i>${esc(i.label)}${i.value && /orcid|scopus|wos|yok|trdizin|openalex/.test(i.type) ? ` <span class="v">${esc(i.value)}</span>` : ""}`;
      return safeUrl(i.url) ? `<a class="id-pill" href="${esc(i.url)}" target="_blank" rel="noopener" title="${esc(i.label)}">${inner}</a>` : `<span class="id-pill" title="${esc(i.label)}">${inner}</span>`;
    }).join("");

    const pub = data.publications.filter((x) => x.status !== "review");
    const n = (ty) => pub.filter((x) => x.type === ty).length;
    const stats = [
      [n("article"), t("stats.articles")],
      [n("conference"), t("stats.conference")],
      [data.metrics && data.metrics.hIndex, t("stats.hindex") + (data.metrics && data.metrics.hIndexSource ? " · " + data.metrics.hIndexSource : "")],
      [n("chapter") + " / " + n("patent"), t("stats.chapter") + " / " + t("stats.patent")],
      [data.certificates.length, t("stats.certificates")],
    ].filter((s) => s[0] !== "" && s[0] != null);
    bind("stats").innerHTML = stats.map(([v, l]) => `<div class="stat"><b>${esc(kuNum(v))}</b><span>${esc(l)}</span></div>`).join("");
    const rows = (data.citationMetrics || []).map((r) => (oa && oa.author && /^openalex$/i.test(r.db) ? { ...r, pubs: oa.author.works, cites: oa.author.cites, h: oa.author.h, i10: oa.author.i10 } : r));
    const cm = bind("citeMetrics");
    if (!rows.length) { cm.innerHTML = ""; } else {
      const H = t("metricsCols");
      const cell = (v) => (v === "" || v == null ? `<span class="muted">—</span>` : esc(kuNum(v)));
      cm.innerHTML = `<details class="metrics-box"><summary><i class="fa-solid fa-chart-column"></i> ${esc(t("metricsTitle"))}` +
        `${data.metrics && data.metrics.asOf ? ` <span class="muted small">(${esc(t("asOf"))} ${fmtDate(data.metrics.asOf)})</span>` : ""}</summary>` +
        `<div class="table-wrap"><table class="courses mtable"><thead><tr>${H.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>` +
        rows.map((r) => `<tr>${[`<b>${esc(r.db)}</b>`, cell(r.pubs), cell(r.cites), cell(r.h), cell(r.i10)].map((x, i) => `<td data-label="${esc(H[i])}"><div>${x}</div></td>`).join("")}</tr>`).join("") +
        `</tbody></table></div><p class="small" style="margin:6px 0 12px"><a href="citations.html${new URLSearchParams(location.search).has("lang") ? "?lang=" + lang : ""}"><i class="fa-solid fa-chart-pie"></i> ${esc(t("cit.link"))} →</a></p></details>`;
    }
  }

  function renderAbout() {
    if (!bind("bio")) return;
    bind("bio").textContent = tr(data.profile.bio);
    bind("keywords").innerHTML = (data.profile.keywords || []).map((k) => `<span class="chip">${esc(tr(k))}</span>`).join("");
    const news = [...(data.news || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
    bind("news").innerHTML = news.map((n) => {
      const u = safeUrl(n.link);
      const txt = esc(tr(n.text));
      return `<li><time>${fmtDate(n.date)}</time>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${txt}</a>` : txt}</li>`;
    }).join("");
  }

  const R_ICONS = ["fa-solid fa-tooth", "fa-solid fa-magnifying-glass-chart", "fa-solid fa-seedling", "fa-solid fa-diagram-project", "fa-solid fa-microchip", "fa-solid fa-brain"];
  function renderResearch() {
    set("research", (data.research || []).map((r, i) =>
      `<div class="r-card"><div class="ic"><i class="${R_ICONS[i % R_ICONS.length]}"></i></div><h3>${esc(tr(r.title))}</h3><p>${esc(tr(r.desc))}</p></div>`).join(""));
  }

  // ---------------------------------------------------------------- publications
  const TABS = ["all", "article", "conference", "chapter", "thesis", "patent", "review"];
  function pubMatches(p, tab) {
    if (tab === "all") return p.status !== "review";
    if (tab === "review") return p.status === "review";
    return p.type === tab && p.status !== "review";
  }
  function highlight(authors) {
    return esc(authors).replace(/(Elham(?:\s+T\.)?(?:\s+Tahsin)?\s+Yasin)/gi, "<strong>$1</strong>");
  }
  function citation(p) {
    const parts = [];
    if (p.authors) parts.push(p.authors + ".");
    parts.push(`(${p.year}).`);
    parts.push(p.title + ".");
    let v = p.venue || "";
    if (p.details) v += (v ? ", " : "") + p.details;
    if (v) parts.push(v + ".");
    if (p.doi) parts.push("https://doi.org/" + p.doi);
    else if (p.url) parts.push(p.url);
    return parts.join(" ");
  }
  function renderPubTabs() {
    if (!bind("pubTabs")) return;
    set("pubExport", window.PaperPage ? `<span class="muted small">${esc(t("pubs.exportAll"))}:</span> <button class="btn" data-export="bib"><i class="fa-solid fa-file-code"></i>BibTeX (.bib)</button> <button class="btn" data-export="ris"><i class="fa-solid fa-file-export"></i>RIS (.ris)</button>` : "");
    bind("pubTabs").innerHTML = TABS.map((k) => {
      const c = data.publications.filter((p) => pubMatches(p, k)).length;
      if (!c && k !== "all") return "";
      return `<button class="tab${state.pubTab === k ? " on" : ""}" role="tab" data-tab="${k}">${esc(t("pubs." + k))}<span class="n">${kuNum(c)}</span></button>`;
    }).join("");
  }
  // Topics are recognised from the title (a publication can have more than one).
  const TOPICS = [
    ["medical", /dental|dentist|tooth|teeth|molar|mandib|maxill|implant|radiograph|\boral\b|panoramic|intraoral|mammogra|breast|cancer|colon|\bct\b|skin|melanoma|dermoscop|heart|health|covid|kidney|medical|clinic/i],
    ["agri", /leaf|leaves|plant|fruit|seed|maize|\bcorn\b|hazelnut|apple|orange|banana|\bdates?\b|guava|potato|pumpkin|\bfigs?\b|okra|pomegranate|sugarcane|mulberry|soybean|groundnut|black gram|pudina|dragon|\beggs?\b|fish|biscuit|taralli|nutrition|food|meal|crop|agri/i],
    ["optim", /optimi[sz]|swarm|wolf|cheetah|aquila|archimedes|henry gas|metaheuristic/i],
    ["biblio", /bibliometric|\breview\b|survey|trends/i],
  ];
  const topicsOf = (p) => { const s = TOPICS.filter(([, re]) => re.test(p.title || "")).map(([k]) => k); return s.length ? s : ["other"]; };
  const IDX = [["q1", /Q1/], ["sci", /SCI-Expanded/i], ["scopus", /Scopus/i], ["trIdx", /^TR/i]];
  const sumText = (p) => (p.summary && typeof p.summary === "object" ? Object.values(p.summary).join(" ") : p.summary || "");
  function filteredPubs(ignoreTab) {
    const q = state.q.trim().toLowerCase();
    let list = data.publications.filter((p) => (ignoreTab ? p.status !== "review" || state.pubTab === "review" : pubMatches(p, state.pubTab)));
    if (q) list = list.filter((p) => [p.title, p.authors, p.venue, p.year, p.doi, sumText(p)].join(" ").toLowerCase().includes(q));
    if (state.topic) list = list.filter((p) => topicsOf(p).includes(state.topic));
    if (state.year) list = list.filter((p) => String(p.year) === state.year);
    if (state.idx) { const re = (IDX.find(([k]) => k === state.idx) || [, /$^/])[1]; list = list.filter((p) => re.test(p.index || "")); }
    if (state.oaOnly) list = list.filter((p) => p.license || p.file);
    return list;
  }
  function syncUrl() {
    const u = new URLSearchParams(location.search);
    const put = (k, v, def) => (v && v !== def ? u.set(k, v) : u.delete(k));
    put("type", state.pubTab, "all"); put("q", state.q.trim(), ""); put("topic", state.topic, ""); put("year", state.year, ""); put("idx", state.idx, ""); put("oa", state.oaOnly ? "1" : "", ""); put("sort", state.sort, "newest");
    try { history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "") + location.hash); } catch (e) {}
  }
  function renderPubFilters() {
    const box = bind("pubFilters"); if (!box) return;
    const pubs = data.publications.filter((p) => p.status !== "review");
    const topicN = (k) => pubs.filter((p) => topicsOf(p).includes(k)).length;
    const years = [...new Set(pubs.map((p) => String(p.year)).filter(Boolean))].sort().reverse();
    const idxs = IDX.filter(([, re]) => pubs.some((p) => re.test(p.index || "")));
    const opt = (v, l, cur) => `<option value="${esc(v)}"${v === cur ? " selected" : ""}>${esc(l)}</option>`;
    const sorts = [["newest", t("flt.newest")], ["oldest", t("flt.oldest")], ...(oa ? [["cited", t("flt.cited")]] : []), ["title", t("flt.title")]];
    box.innerHTML = `<div class="topic-chips" role="group" aria-label="${esc(t("flt.topic"))}">
        <button class="tchip${!state.topic ? " on" : ""}" data-topic="">${esc(t("flt.allTopics"))}</button>
        ${["medical", "agri", "optim", "biblio", "other"].filter((k) => topicN(k)).map((k) => `<button class="tchip t-${k}${state.topic === k ? " on" : ""}" data-topic="${k}">${esc(t("topics." + k))}<span class="n">${kuNum(topicN(k))}</span></button>`).join("")}</div>
      <div class="flt-row">
        <label class="flt"><span>${esc(t("flt.year"))}</span><select data-flt="year">${opt("", t("flt.allYears"), state.year)}${years.map((y) => opt(y, kuNum(y), state.year)).join("")}</select></label>
        ${idxs.length ? `<label class="flt"><span>${esc(t("flt.index"))}</span><select data-flt="idx">${opt("", t("flt.allIdx"), state.idx)}${idxs.map(([k]) => opt(k, t("flt." + k), state.idx)).join("")}</select></label>` : ""}
        <label class="flt"><span>${esc(t("flt.sort"))}</span><select data-flt="sort">${sorts.map(([k, l]) => opt(k, l, state.sort)).join("")}</select></label>
        <label class="flt chk"><input type="checkbox" data-flt="oaOnly"${state.oaOnly ? " checked" : ""}> <i class="fa-solid fa-lock-open"></i> ${esc(t("flt.oaOnly"))}</label>
      </div>`;
    const s = bind("pubSearch"); if (s && s.value !== state.q) s.value = state.q;
  }
  function renderPubs() {
    if (!bind("pubList")) return;
    const list = filteredPubs();
    const total = data.publications.filter((p) => pubMatches(p, state.pubTab)).length;
    const cites = (p) => citedBy(p) || 0;
    const sorters = { newest: (a, b) => (b.year - a.year), oldest: (a, b) => (a.year - b.year), cited: (a, b) => cites(b) - cites(a) || (b.year - a.year), title: (a, b) => String(a.title).localeCompare(String(b.title)) };
    list.sort(sorters[state.sort] || sorters.newest);
    const active = state.q || state.topic || state.year || state.idx || state.oaOnly || state.sort !== "newest";
    const cnt = bind("pubCount");
    if (cnt) cnt.innerHTML = `<span>${esc(t("flt.showing").replace("{n}", kuNum(list.length)).replace("{m}", kuNum(total)))}</span>` +
      (active ? ` <button class="linkish" data-clear-flt><i class="fa-solid fa-xmark"></i> ${esc(t("flt.clear"))}</button> <button class="linkish" data-copy-flt><i class="fa-solid fa-link"></i> ${esc(t("flt.link"))}</button>` : "");
    if (!list.length) { bind("pubList").innerHTML = `<div class="empty">${esc(t("pubs.none"))}</div>`; return; }
    const byYear = state.sort === "newest" || state.sort === "oldest";
    let html = "", year = null;
    list.forEach((p) => {
      if (byYear && p.year !== year) { year = p.year; html += `<div class="year-h">${esc(kuNum(year))}</div>`; }
      html += pubItem(p);
    });
    bind("pubList").innerHTML = html;
  }
  function pubItem(p) {
      const badges = [];
      if (p.status === "review") badges.push(`<span class="badge rev">${esc(t("pubs.underReview"))}</span>`);
      if (p.index) badges.push(`<span class="badge${/Q1/.test(p.index) ? " q1" : ""}">${esc(p.index)}</span>`);
      if (p.status !== "review" && window.PaperPage) {
        const pp = esc(window.PaperPage.fileName(p));
        if (p.graphical) badges.push(`<a class="badge ga-b" href="${pp}"><i class="fa-regular fa-image"></i> ${esc(t("pubs.ga"))}</a>`);
        const sm = p.summary && typeof p.summary === "object" ? (p.summary.en || p.summary.tr || p.summary.ku) : p.summary;
        if (sm) badges.push(`<a class="badge ga-b" href="${pp}"><i class="fa-regular fa-lightbulb"></i> ${esc(t("pubs.plain"))}</a>`);
      }
      const cb = citedBy(p);
      if (cb > 0) badges.push(`<a class="badge cited" href="citations.html${new URLSearchParams(location.search).has("lang") ? "?lang=" + lang : ""}" title="OpenAlex"><i class="fa-solid fa-quote-left"></i> ${esc(t("pubs.citedBy").replace("{n}", kuNum(cb)))}</a>`);
      if (p.license || p.file) badges.push(`<span class="badge oa"><i class="fa-solid fa-lock-open"></i> ${esc(t("pubs.openAccess"))}${p.license ? " · " + esc(p.license) : ""}</span>`);
      const acts = [];
      if (p.file && safeUrl(p.file)) acts.push(`<a class="btn primary" href="${esc(p.file)}" target="_blank" rel="noopener"><i class="fa-solid fa-file-pdf"></i>${esc(t("pubs.pdf"))}</a>`);
      if (p.doi) acts.push(`<a class="btn" href="https://doi.org/${esc(p.doi)}" target="_blank" rel="noopener"><i class="ai ai-doi"></i>${esc(t("pubs.doi"))}</a>`);
      if (p.url && safeUrl(p.url)) acts.push(`<a class="btn" href="${esc(p.url)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>${esc(t("pubs.link"))}</a>`);
      if (p.status !== "review") {
        acts.push(`<button class="btn" data-cite="${esc(p.id)}"><i class="fa-solid fa-quote-right"></i>${esc(t("pubs.cite"))}</button>`);
        if (window.PaperPage) acts.push(`<span class="dl-group"><button class="btn" data-export="bib" data-id="${esc(p.id)}" title="BibTeX">BibTeX</button><button class="btn" data-export="ris" data-id="${esc(p.id)}" title="RIS: EndNote, Zotero, Mendeley">RIS</button></span>`);
      }
      return `<article class="pub"><div>
        <p class="pub-title">${p.status !== "review" && window.PaperPage ? `<a href="${esc(window.PaperPage.fileName(p))}">${esc(p.title)}</a>` : esc(p.title)}</p>
        ${p.authors ? `<p class="pub-authors">${highlight(p.authors)}</p>` : ""}
        <p class="pub-meta"><em>${esc(p.venue)}</em>${p.details ? ", " + esc(p.details) : ""}${p.doi ? ` · doi:${esc(p.doi)}` : ""}</p>
        <div class="badges">${badges.join("")}</div></div>
        <div class="pub-actions">${acts.join("")}</div></article>`;
  }
  const moreBtn = (href, label, n) => `<a class="btn primary more-link" href="${href}${new URLSearchParams(location.search).has("lang") ? "?lang=" + lang : ""}">${esc(label)}${n != null ? ` <span class="n">${esc(kuNum(n))}</span>` : ""} <i class="fa-solid fa-arrow-right flip"></i></a>`;
  function renderHomePreviews() {
    if (!HOME) return;
    const pubs = data.publications.map((p, i) => [p, i]).filter(([p]) => p.status !== "review" && p.type !== "thesis")
      .sort((a, b) => (b[0].year - a[0].year) || (a[1] - b[1])).slice(0, 3).map(([p]) => p);
    set("recentPubs", pubs.map(pubItem).join(""));
    set("morePubs", moreBtn("publications.html", t("allPubs"), data.publications.filter((p) => p.status !== "review").length));
    set("softwarePreview", (data.software || []).slice(0, 3).map(swCard).join(""));
    set("moreProjects", moreBtn("projects.html", t("allProjects")));
    set("moreTeaching", moreBtn("teaching.html", t("allTeaching")));
    set("experiencePreview", (data.experience || []).slice(0, 3).map(expItem).join(""));
    set("moreExperience", moreBtn("experience.html", t("allExperience")));
    const certs = [...data.certificates].sort((a, b) => (a.category === "award" ? 0 : 1) - (b.category === "award" ? 0 : 1) || String(b.date).localeCompare(String(a.date))).slice(0, 6);
    set("certPreview", certs.map(certCard).join(""));
    set("moreCerts", moreBtn("certificates.html", t("allCerts"), data.certificates.length));
    const qq = new URLSearchParams(location.search).has("lang") ? "?lang=" + lang : "";
    set("beyond", [["books", "📚", "pages.booksSub"], ["art", "🎨", "pages.artSub"], ["music", "🎶", "pages.musicSub"], ["travel", "🗺️", "pages.travelSub"]].map(([k, em, sub]) =>
      `<a href="${k}.html${qq}"><span class="em" aria-hidden="true">${em}</span><span><b>${esc(t("pages." + k))}</b><span>${esc(t(sub))}</span></span></a>`).join(""));
  }

  // ---------------------------------------------------------------- charts (inline SVG, no library)
  function barChart(rows, cls, label) {
    const W = 520, H = 230, padL = 8, padR = 8, top = 26, bottom = 30;
    const max = Math.max(1, ...rows.map((r) => r.v));
    const slot = (W - padL - padR) / rows.length, bw = Math.min(46, slot * 0.62);
    const ih = H - top - bottom;
    const bars = rows.map((r, i) => {
      const x = padL + i * slot + (slot - bw) / 2, h = Math.round((r.v / max) * ih), y = top + ih - h;
      return `<g><rect class="bar ${cls}" x="${x.toFixed(1)}" y="${y}" width="${bw.toFixed(1)}" height="${Math.max(h, r.v ? 2 : 0)}" rx="4"><title>${esc(r.l)}: ${esc(r.v)}</title></rect>` +
        `<text class="val" x="${(x + bw / 2).toFixed(1)}" y="${y - 6}" text-anchor="middle">${esc(kuNum(r.v))}</text>` +
        `<text class="lab" x="${(x + bw / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle">${esc(kuNum(r.l))}</text></g>`;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc((label || "") + ": " + rows.map((r) => r.l + " " + r.v).join(", "))}" direction="ltr" preserveAspectRatio="xMidYMid meet"><line class="axis" x1="${padL}" x2="${W - padR}" y1="${top + ih}" y2="${top + ih}"/>${bars}</svg>`;
  }
  function renderCharts() {
    const pubs = data.publications.filter((p) => p.status !== "review" && p.type !== "thesis" && +p.year);
    const box = bind("charts");
    const cards = [];
    if (pubs.length) {
      const ys = pubs.map((p) => +p.year), lo = Math.min(...ys), hi = Math.max(...ys), rows = [];
      for (let y = lo; y <= hi; y++) rows.push({ l: y, v: pubs.filter((p) => +p.year === y).length });
      cards.push(`<figure class="chart"><figcaption>${esc(t("charts.pubs"))}</figcaption>${barChart(rows, "b1", t("charts.pubs"))}<p class="muted small">${esc(t("charts.note"))}</p></figure>`);
    }
    const useOa = oa && oa.byYear && oa.byYear.length && /openalex/i.test((data.metrics && data.metrics.chartSource) || "OpenAlex");
    const cy = (useOa ? oa.byYear : [...(data.citationsByYear || [])]).filter((r) => +r.year).sort((a, b) => a.year - b.year);
    if (cy.length) {
      const src = useOa ? "OpenAlex" : data.metrics && data.metrics.chartSource;
      const asOf = useOa ? oa.updated : data.metrics && data.metrics.asOf;
      cards.push(`<figure class="chart"><figcaption>${esc(t("charts.cites"))}</figcaption>${barChart(cy.map((r) => ({ l: +r.year, v: +r.cites || 0 })), "b2", t("charts.cites"))}` +
        `${src ? `<p class="muted small">${esc(t("charts.source"))}: ${esc(src)}${asOf ? ` · ${esc(t("asOf"))} ${fmtDate(asOf)}` : ""}</p>` : ""}</figure>`);
    }
    if (box) box.innerHTML = cards.length ? `<div class="charts">${cards.join("")}</div><div class="more-row" style="margin:-8px 0 26px">${moreBtn("citations.html", t("cit.link"))}</div>` : "";
  }

  // ---------------------------------------------------------------- projects, teaching, experience
  const swCard = (s) => `
      <div class="sw"><h3><i class="fa-solid fa-cube"></i>${esc(tr(s.name))}</h3><p>${esc(tr(s.desc))}</p>
      ${s.link && safeUrl(s.link) ? `<a class="small" href="${esc(s.link)}" target="_blank" rel="noopener">${esc(t("pubs.link"))} →</a>` : ""}</div>`;
  function renderProjects() {
    set("projects", (data.projects || []).map((p) => `
      <div class="project"><h3>${esc(tr(p.title))}</h3>
        <div class="kv">
          ${p.funder ? `<span><b>${esc(t("funder"))}:</b>${esc(tr(p.funder))}</span>` : ""}
          ${p.number ? `<span><b>${esc(t("projectNo"))}:</b>${esc(p.number)}</span>` : ""}
          ${p.role ? `<span><b>${esc(t("role"))}:</b>${esc(tr(p.role))}</span>` : ""}
          ${p.period ? `<span><i class="fa-regular fa-calendar"></i> ${esc(p.period)}</span>` : ""}
          ${p.status ? `<span class="badge ${p.status === "completed" ? "oa" : "rev"}">${esc(t(p.status === "completed" ? "completed" : "ongoing"))}</span>` : ""}
        </div><p class="muted" style="margin:0">${esc(tr(p.desc))}</p>
        ${p.link && safeUrl(p.link) ? `<p style="margin:8px 0 0"><a href="${esc(p.link)}" target="_blank" rel="noopener">${esc(t("pubs.link"))} →</a></p>` : ""}</div>`).join(""));
    set("software", (data.software || []).map(swCard).join(""));
    if (!bind("datasets")) return;
    const ds = data.datasets || [];
    bind("datasets").innerHTML = `<h2 class="mt">${esc(t("datasets"))}</h2>` + (!ds.length ? `<div class="empty soon"><i class="fa-solid fa-database"></i> ${esc(t("datasetsSoon"))}</div>` : `<div class="grid-3">` + ds.map((d) => {
      const acts = [];
      if (d.doi) acts.push(`<a class="btn" href="https://doi.org/${esc(d.doi)}" target="_blank" rel="noopener"><i class="ai ai-doi"></i>${esc(t("pubs.doi"))}</a>`);
      if (d.link && safeUrl(d.link)) acts.push(`<a class="btn" href="${esc(d.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-database"></i>${esc(t("dataset"))}</a>`);
      return `<div class="sw"><h3><i class="fa-solid fa-database"></i>${esc(tr(d.name))}</h3><p>${esc(tr(d.desc))}</p>
        ${d.license ? `<p class="small"><b>${esc(t("license"))}:</b> ${esc(d.license)}</p>` : ""}
        ${d.paper ? `<p class="small"><b>${esc(t("relatedPaper"))}:</b> ${esc(d.paper)}</p>` : ""}
        ${acts.length ? `<div class="pub-actions">${acts.join("")}</div>` : ""}</div>`;
    }).join("") + `</div>`);
  }
  function renderTeaching() {
    const H = t("courseCols");
    if (!bind("teaching")) return;
    bind("teaching").innerHTML = `<thead><tr>${H.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>` +
      (HOME ? (data.teaching || []).filter((c, i, all) => JSON.stringify(c.org) === JSON.stringify(all[0].org)) : (data.teaching || [])).map((c) => {
        const nm = tr(c.name), orig = c.nameOrig && c.nameOrig !== nm ? `<div class="muted small">${esc(c.nameOrig)}</div>` : "";
        const cells = [`<b>${esc(nm)}</b>${orig}`, c.code ? `<span class="code">${esc(c.code)}</span>` : `<span class="muted">—</span>`,
          esc(tr(c.semester) || c.period || ""), tr(c.language) ? esc(tr(c.language)) : `<span class="muted">—</span>`,
          `${esc(tr(c.department))}${c.org ? `<div class="muted small">${esc(tr(c.org))}</div>` : ""}`, esc(tr(c.year))];
        return `<tr>${cells.map((x, i) => `<td data-label="${esc(H[i])}"><div>${x}</div></td>`).join("")}</tr>`;
      }).join("") + "</tbody>";
    renderMaterials(); renderSupervision();
  }
  const M_ICON = { slides: "fa-solid fa-person-chalkboard", notes: "fa-solid fa-book-open-reader", assignment: "fa-solid fa-pen-to-square", exam: "fa-solid fa-list-check", lab: "fa-solid fa-flask", other: "fa-solid fa-paperclip" };
  function renderMaterials() {
    if (!bind("materials")) return;
    const mats = data.materials || [];
    const courses = (data.teaching || []).filter((c) => mats.some((m) => m.course === c.id));
    const other = mats.filter((m) => !(data.teaching || []).some((c) => c.id === m.course));
    const item = (m) => {
      const u = safeUrl(m.file) || safeUrl(m.link), ty = M_ICON[m.type] ? m.type : "other";
      const body = `<i class="${M_ICON[ty]}"></i><span><span class="mt-t">${esc(tr(m.title))}</span><span class="muted small">${esc(t("materials." + ty))}${m.date ? " · " + fmtDate(m.date) : ""}</span></span>`;
      return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener">${body}</a>` : `<span class="nolink">${body}</span>`}</li>`;
    };
    const card = (title, sub, list) => `<div class="mat-card"><h3>${esc(title)}${sub ? ` <span class="code">${esc(sub)}</span>` : ""}</h3><ul class="mat-list">${list.map(item).join("")}</ul></div>`;
    let html = `<h2 class="mt">${esc(t("materials.title"))}</h2>`;
    if (!mats.length) html += `<div class="empty soon"><i class="fa-regular fa-folder-open"></i> ${esc(t("materials.soon"))}</div>`;
    else html += `<div class="grid-2">` + courses.map((c) => card(tr(c.name), c.code, mats.filter((m) => m.course === c.id))).join("") +
      (other.length ? card(t("materials.other"), "", other) : "") + `</div>`;
    bind("materials").innerHTML = html;
  }
  function renderSupervision() {
    if (!bind("supervision")) return;
    const sv = data.supervision || [];
    bind("supervision").innerHTML = `<h2 class="mt">${esc(t("supervision.title"))}</h2>` + (!sv.length ? `<div class="empty soon"><i class="fa-solid fa-user-graduate"></i> ${esc(t("supervision.soon"))}</div>` : `<ul class="plain sup">` + sv.map((x) => {
      const st = ["evaluation", "ongoing", "completed"].includes(x.status) ? x.status : "";
      return `<li><b>${esc(tr(x.title))}</b><div class="muted small">${[x.program && esc(x.program), x.role && esc(tr(x.role)), x.student && `${esc(t("supervision.student"))}: ${esc(x.student)}`, x.period && esc(kuNum(x.period))].filter(Boolean).join(" · ")}
        ${st ? ` <span class="badge ${st === "completed" ? "oa" : "rev"}">${esc(t("supervision." + st))}</span>` : ""}</div></li>`;
    }).join("") + `</ul>`);
  }
  function span(a, b) {
    const end = b === "present" ? t("present") : b;
    return kuNum(a && end && a !== end ? `${a} – ${end}` : (a || end || ""));
  }
  const expItem = (e) => `<li><div class="when">${esc(span(e.start, e.end))}</div>
      <h3>${esc(tr(e.role))}</h3><div class="org">${esc(tr(e.org))}${e.place ? " · " + esc(tr(e.place)) : ""}</div><p>${esc(tr(e.desc))}</p></li>`;
  function renderExperience() {
    set("experience", (data.experience || []).map(expItem).join(""));
    set("education", (data.education || []).map((e) => `<li><div class="when">${esc(kuNum(e.year))}</div>
      <h3>${esc(tr(e.degree))}</h3><div class="org">${esc(tr(e.org))}${e.place ? " · " + esc(tr(e.place)) : ""}</div><p>${esc(tr(e.details))}</p></li>`).join(""));
    set("service", (data.service || []).map((s) => `<li><b>${esc(tr(s.role))}</b> — ${esc(tr(s.org))} <span class="muted">(${esc(kuNum(s.period))})</span></li>`).join(""));
    set("languages", (data.languages || []).map((l) => `<li><b>${esc(tr(l.name))}</b> — ${esc(tr(l.level))}${l.cert ? ` <span class="muted">· ${esc(l.cert)}</span>` : ""}</li>`).join(""));
    set("skills", (data.skills || []).map((s) => `<span class="chip">${esc(s)}</span>`).join(""));
  }

  // ---------------------------------------------------------------- certificates
  const C_GROUPS = [["award", "fa-solid fa-trophy"], ["training", "fa-solid fa-chalkboard-user"], ["language", "fa-solid fa-language"], ["online", "fa-solid fa-laptop"], ["volunteer", "fa-solid fa-hand-holding-heart"]];
  const openGroups = new Set();
  const certCard = (c) => `<div class="cert"><div class="ic"><i class="${/\.(jpe?g|png|webp)$/i.test(c.file || "") ? "fa-regular fa-image" : c.file ? "fa-regular fa-file-pdf" : "fa-solid fa-award"}"></i></div>
          <div><div class="t">${esc(tr(c.title))}</div><div class="s">${esc(tr(c.issuer))}${c.issuer && c.date ? " · " : ""}${fmtDate(c.date)}</div>
          ${c.note ? `<div class="s">${esc(tr(c.note))}</div>` : ""}
          ${c.file && safeUrl(c.file) ? `<a class="v" href="${esc(c.file)}" target="_blank" rel="noopener">${esc(t("certs.view"))} →</a>` : ""}</div></div>`;
  function renderCerts() {
    if (!bind("certificates")) return;
    bind("certificates").innerHTML = C_GROUPS.map(([g, icon]) => {
      const list = data.certificates.filter((c) => c.category === g).sort((a, b) => String(b.date).localeCompare(String(a.date)));
      if (!list.length) return "";
      const collapsible = list.length > 12;
      const collapsed = collapsible && !openGroups.has(g);
      return `<div class="cert-group${collapsed ? " collapsed" : ""}"><h2 class="cg-h"><i class="${icon}"></i>${esc(t("certs." + g))}<span class="n">${kuNum(list.length)}</span></h2>
        <div class="cert-grid">${list.map(certCard).join("")}</div>
        ${collapsible ? `<button class="btn more" data-group="${g}">${esc(t(collapsed ? "certs.showAll" : "certs.showLess"))}</button>` : ""}</div>`;
    }).join("");
  }

  function renderContact() {
    bind("year").textContent = new Date().getFullYear();
    bind("updated").textContent = fmtDate(data.meta && data.meta.updated);
    if (!bind("contact")) return;
    const p = data.profile, items = [];
    const emails = [p.email, p.email2].filter(Boolean);
    if (emails.length) items.push(`<div class="c-item"><div class="lbl">${esc(t("contact.email"))}</div>${emails.map((e) => `<div class="val"><i class="fa-solid fa-envelope"></i><a href="mailto:${esc(e)}">${esc(e)}</a></div>`).join("")}</div>`);
    if (p.phone) items.push(`<div class="c-item"><div class="lbl">${esc(t("contact.phone"))}</div><div class="val"><i class="fa-solid fa-phone"></i>${esc(p.phone)}</div></div>`);
    if (p.office) items.push(`<div class="c-item"><div class="lbl">${esc(t("contact.address"))}</div><div class="val"><i class="fa-solid fa-location-dot"></i>${esc(tr(p.office))}</div></div>`);
    items.push(`<div class="c-item qr"><img src="img/qr.svg" alt="QR code: https://elhamty.github.io" width="132" height="132"><div>
      <div class="lbl">${esc(t("qr.title"))}</div><div class="small">${esc(t("qr.scan"))}</div>
      <div class="small qr-dl"><a href="img/qr.png" download="elham-yasin-qr.png">${esc(t("qr.png"))}</a> · <a href="img/qr.svg" download="elham-yasin-qr.svg">${esc(t("qr.svg"))}</a></div>
      <a class="btn cv-big" href="${esc(cvHref())}" target="_blank" rel="noopener"><i class="fa-solid fa-file-arrow-down"></i>${esc(t("contact.cv"))}</a></div></div>`);
    bind("contact").innerHTML = items.join("");
  }

  window.SITE = { get lang() { return lang; }, get data() { return data; }, get oa() { return oa; }, t, tr, esc, kuNum, fmtDate, safeUrl, toast: (m) => toast(m) };
  function renderAll() {
    applyStatic(); renderHero(); renderAbout(); renderResearch(); renderCharts(); renderPubTabs(); renderPubFilters(); renderPubs(); renderHomePreviews();
    renderProjects(); renderTeaching(); renderExperience(); renderCerts(); renderContact(); showVisits();
    document.dispatchEvent(new CustomEvent("site:render"));
  }

  // ---------------------------------------------------------------- events
  function toast(msg) { const el = $(".toast"); el.textContent = msg; el.classList.add("show"); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove("show"), 1800); }
  document.addEventListener("click", (e) => {
    const lb = e.target.closest(".lang button");
    if (lb) { lang = lb.dataset.lang; try { localStorage.setItem("lang", lang); const u = new URLSearchParams(location.search); u.set("lang", lang); history.replaceState(null, "", "?" + u + location.hash); } catch (_) {} renderAll(); return; }
    const tab = e.target.closest("[data-tab]");
    if (tab) { state.pubTab = tab.dataset.tab; renderPubTabs(); renderPubs(); syncUrl(); return; }
    const tc = e.target.closest("[data-topic]");
    if (tc) { state.topic = tc.dataset.topic; renderPubFilters(); renderPubs(); syncUrl(); return; }
    if (e.target.closest("[data-clear-flt]")) { Object.assign(state, { q: "", topic: "", year: "", idx: "", oaOnly: false, sort: "newest" }); renderPubFilters(); renderPubs(); syncUrl(); return; }
    if (e.target.closest("[data-copy-flt]")) { (navigator.clipboard ? navigator.clipboard.writeText(location.href) : Promise.reject()).then(() => toast(t("flt.copied")), () => window.prompt("", location.href)); return; }
    const dd = e.target.closest(".dd-btn");
    document.querySelectorAll(".nav-dd.open").forEach((x) => { if (!dd || !x.contains(dd)) { x.classList.remove("open"); x.querySelector(".dd-btn").setAttribute("aria-expanded", "false"); } });
    if (dd) { const box = dd.parentElement, open = !box.classList.contains("open"); box.classList.toggle("open", open); dd.setAttribute("aria-expanded", String(open)); return; }
    const ex = e.target.closest("[data-export]");
    if (ex && window.PaperPage) {
      const kind = ex.dataset.export, all = !ex.dataset.id;
      const list = all ? data.publications.filter((p) => p.status !== "review") : [data.publications.find((x) => x.id === ex.dataset.id)];
      const txt = list.map((p) => (kind === "bib" ? window.PaperPage.bibtex(p) : window.PaperPage.ris(p))).join(kind === "bib" ? "\n" : "");
      const blob = new Blob([txt], { type: kind === "bib" ? "application/x-bibtex" : "application/x-research-info-systems" });
      const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
      a.download = (all ? "elham-tahsin-yasin-publications" : list[0].id) + "." + kind; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      return;
    }
    const cite = e.target.closest("[data-cite]");
    if (cite) {
      const p = data.publications.find((x) => x.id === cite.dataset.cite);
      const txt = citation(p);
      (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(() => toast(t("pubs.copied")), () => window.prompt("", txt));
      return;
    }
    const more = e.target.closest("[data-group]");
    if (more) { const g = more.dataset.group; openGroups.has(g) ? openGroups.delete(g) : openGroups.add(g); renderCerts(); return; }
    const mb = e.target.closest(".menu-btn");
    if (mb) { const n = $(".nav"); n.classList.toggle("open"); mb.setAttribute("aria-expanded", n.classList.contains("open")); return; }
    if (e.target.closest(".nav a")) $(".nav").classList.remove("open");
  });
  let deb;
  if (bind("pubSearch")) bind("pubSearch").addEventListener("input", (e) => { clearTimeout(deb); deb = setTimeout(() => { state.q = e.target.value; renderPubs(); syncUrl(); }, 120); });
  document.addEventListener("change", (e) => {
    const f = e.target.closest("[data-flt]"); if (!f) return;
    state[f.dataset.flt] = f.type === "checkbox" ? f.checked : f.value;
    renderPubs(); syncUrl();
  });

  // ---------------------------------------------------------------- visit counter
  // Counts one visit per browser session (opening the site again later counts again);
  // moving between pages of the site in the same session only reads the number.
  let visitCount = null;
  function showVisits() {
    if (visitCount == null) return;
    const loc = { en: "en-US", tr: "tr-TR", ku: "ar-IQ" }[lang] || "en-US";
    const n = Number(visitCount).toLocaleString(loc);
    bind("visitCount").textContent = n;
    bind("visits").hidden = false;
    const hv = bind("visitsHero");
    if (hv) { hv.innerHTML = `<i class="fa-regular fa-eye"></i> <b>${esc(n)}</b> ${esc(t("visitsLong"))}`; hv.hidden = false; }
  }
  function getJSON(url) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = setTimeout(() => ctrl && ctrl.abort(), 6000);
    return fetch(url, { cache: "no-store", signal: ctrl ? ctrl.signal : undefined })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { const v = Number(j && j.value); if (!Number.isFinite(v)) throw new Error("bad value"); return v; })
      .finally(() => clearTimeout(timer));
  }
  function countVisit() {
    let counted = false;
    try { counted = sessionStorage.getItem("visitCounted") === "1"; } catch (e) {}
    const op = counted ? "get" : "hit";
    const primary = `https://abacus.jasoncameron.dev/${op}/elhamty-github-io/visits`;
    const backup = `https://countapi.mileshilliard.com/api/v1/${op}/elhamty-github-io-visits`;
    getJSON(primary).catch(() => getJSON(backup))
      .then((v) => { visitCount = v; try { sessionStorage.setItem("visitCounted", "1"); } catch (e) {} showVisits(); })
      .catch(() => {});
  }
  countVisit();

  // Visitor statistics with GoatCounter (no cookies), when a code is set in the admin page.
  function goatcounter() {
    const code = String((data.profile && data.profile.goatcounter) || "").trim().toLowerCase();
    if (!/^[a-z0-9-]{2,40}$/.test(code) || document.querySelector("script[data-goatcounter]")) return;
    const s = document.createElement("script");
    s.async = true; s.src = "https://gc.zgo.at/count.js"; s.dataset.goatcounter = `https://${code}.goatcounter.com/count`;
    document.body.appendChild(s);
  }

  applyStatic();
  fetch("data/openalex.json", { cache: "no-cache" }).then((r) => (r.ok ? r.json() : null)).then((j) => {
    if (!j) return; oa = j; if (data) { renderHero(); renderCharts(); renderPubTabs(); renderPubFilters(); renderPubs(); renderHomePreviews(); document.dispatchEvent(new CustomEvent("site:oa")); }
  }).catch(() => {});
  fetch("data/content.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((d) => { data = d; renderAll(); goatcounter(); })
    .catch((err) => { const el = $("main"); if (el) el.insertAdjacentHTML("afterbegin", `<p class="wrap empty">Could not load data/content.json (${esc(err.message)}).</p>`); });
})();

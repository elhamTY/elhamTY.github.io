/* Builds one static page per publication (paper/<id>.html) with Google Scholar ("Highwire Press")
   meta tags, plus BibTeX and RIS exports. Used by the admin page when a publication is saved,
   by the publications page for the download buttons, and by the build script. */
(function (root) {
  "use strict";
  const SITE = "https://elhamty.github.io/";
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const authorsOf = (p) => String(p.authors || "").split(/\s*,\s*(?![^()]*\))/).map((a) => a.trim()).filter((a) => a && !/^et al\.?$/i.test(a));
  const fileName = (p) => "paper/" + String(p.id).replace(/[^A-Za-z0-9_-]/g, "") + ".html";
  const hasPage = (p) => p && p.id && p.status !== "review";

  function parseDetails(d) {
    const out = {}; d = String(d || "");
    const m = d.match(/^\s*(\d+)\s*(?:\(([^)]+)\))?\s*(?:,\s*(.+))?$/);
    let pages = "";
    if (m) { out.volume = m[1]; if (m[2]) out.issue = m[2]; pages = m[3] || ""; }
    else if (/^\s*[A-Za-z]?\d+\s*[–-]\s*[A-Za-z]?\d+/.test(d)) pages = d;
    pages = pages.replace(/\s*\(.*$/, "").trim();
    const pr = pages.match(/^([A-Za-z]?\d+)\s*[–-]\s*([A-Za-z]?\d+)$/);
    if (pr) { out.first = pr[1]; out.last = pr[2]; }
    else if (/^[A-Za-z]?\d+$/.test(pages)) out.article = pages;
    return out;
  }
  // "Elham Tahsin Yasin" -> {last: "Yasin", first: "Elham Tahsin"}
  function splitName(a) {
    const parts = a.replace(/\./g, ". ").replace(/\s+/g, " ").trim().split(" ");
    if (parts.length === 1) return { last: parts[0], first: "" };
    return { last: parts[parts.length - 1], first: parts.slice(0, -1).join(" ") };
  }
  const plain = (s) => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^A-Za-z0-9]/g, "");

  function bibtex(p) {
    const d = parseDetails(p.details), au = authorsOf(p);
    const first = au[0] ? splitName(au[0]).last : "anon";
    const word = (String(p.title || "").match(/[A-Za-z]{4,}/) || ["paper"])[0];
    const key = plain(first).toLowerCase() + p.year + plain(word).toLowerCase();
    const type = { article: "article", conference: "inproceedings", chapter: "incollection", thesis: /ph\.?\s*d/i.test(p.venue) ? "phdthesis" : "mastersthesis", patent: "misc" }[p.type] || "misc";
    const f = [["title", `{${p.title}}`], ["author", au.map((a) => { const n = splitName(a); return n.first ? `${n.last}, ${n.first}` : n.last; }).join(" and ")], ["year", p.year]];
    if (type === "article") f.push(["journal", p.venue]);
    else if (type === "inproceedings") f.push(["booktitle", p.venue]);
    else if (type === "incollection") f.push(["booktitle", p.venue]);
    else if (/thesis/.test(type)) f.push(["school", String(p.venue || "").replace(/^(Ph\.?D\.?|M\.?Sc\.?)\s*Thesis,\s*/i, "")]);
    else if (p.venue) f.push(["howpublished", p.venue]);
    if (d.volume) f.push(["volume", d.volume]);
    if (d.issue) f.push(["number", d.issue]);
    if (d.first) f.push(["pages", `${d.first}--${d.last}`]);
    else if (d.article) f.push(["pages", d.article]);
    if (p.doi) f.push(["doi", p.doi]);
    f.push(["url", p.doi ? "https://doi.org/" + p.doi : SITE + fileName(p)]);
    return `@${type}{${key},\n` + f.filter(([, v]) => v !== "" && v != null).map(([k, v]) => `  ${k} = {${String(v).replace(/^\{(.*)\}$/, "{$1}")}}`).join(",\n") + "\n}\n";
  }

  function ris(p) {
    const d = parseDetails(p.details);
    const ty = { article: "JOUR", conference: "CPAPER", chapter: "CHAP", thesis: "THES", patent: "PAT" }[p.type] || "GEN";
    const L = [["TY", ty], ["TI", p.title]];
    authorsOf(p).forEach((a) => { const n = splitName(a); L.push(["AU", n.first ? `${n.last}, ${n.first}` : n.last]); });
    L.push(["PY", p.year]);
    if (p.venue) L.push([p.type === "article" ? "JO" : "T2", p.venue]);
    if (d.volume) L.push(["VL", d.volume]);
    if (d.issue) L.push(["IS", d.issue]);
    if (d.first) { L.push(["SP", d.first]); L.push(["EP", d.last]); } else if (d.article) L.push(["SP", d.article]);
    if (p.doi) L.push(["DO", p.doi]);
    L.push(["UR", p.doi ? "https://doi.org/" + p.doi : SITE + fileName(p)]);
    L.push(["ER", ""]);
    return L.map(([k, v]) => `${k}  - ${v}`).join("\r\n") + "\r\n";
  }

  function apa(p) {
    let s = `${p.authors ? p.authors + ". " : ""}(${p.year}). ${p.title}.`;
    const v = [p.venue, p.details].filter(Boolean).join(", ");
    if (v) s += ` ${v}.`;
    if (p.doi) s += ` https://doi.org/${p.doi}`;
    return s;
  }

  const paras = (s) => String(s || "").replace(/\r/g, "").split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean).map((x) => `<p>${esc(x).replace(/\n/g, "<br>")}</p>`).join("");
  const sumOf = (p) => (p.summary && typeof p.summary === "object" ? p.summary : { en: p.summary || "" });
  const gaOf = (p) => (p.graphical && /^img\//.test(p.graphical) ? p.graphical : "");
  function gaHtml(p) {
    const g = gaOf(p); if (!g) return "";
    return `<figure class="ga"><a href="../${esc(g)}" target="_blank" rel="noopener"><img src="../${esc(g)}" alt="Graphical abstract: ${esc(p.title)}" loading="lazy"></a><figcaption>Graphical abstract</figcaption></figure>`;
  }
  // Plain-language summary: English shown, Turkish and Kurdish (if written) folded below it.
  function summaryHtml(p) {
    const s = sumOf(p); if (!s.en && !s.tr && !s.ku) return "";
    const first = s.en ? "en" : s.tr ? "tr" : "ku";
    const LBL = { en: ["In plain English", "en", "ltr"], tr: ["Türkçe özet (sade dille)", "tr", "ltr"], ku: ["کورتە بە زمانی سادە (کوردی)", "ckb", "rtl"] };
    const others = ["en", "tr", "ku"].filter((l) => l !== first && s[l]);
    return `<section class="plain-sum"><h2 class="mt"><i class="fa-regular fa-lightbulb"></i> ${first === "en" ? "In plain words" : esc(LBL[first][0])}</h2>
    <div class="card plain-card" lang="${LBL[first][1]}" dir="${LBL[first][2]}">${paras(s[first])}</div>
    ${others.map((l) => `<details class="metrics-box plain-more"><summary>${esc(LBL[l][0])}</summary><div lang="${LBL[l][1]}" dir="${LBL[l][2]}" class="plain-txt">${paras(s[l])}</div></details>`).join("")}</section>`;
  }

  function page(p, opts) {
    opts = opts || {};
    const d = parseDetails(p.details), au = authorsOf(p);
    const url = SITE + fileName(p);
    const pdf = p.file && /^files\//.test(p.file) ? SITE + p.file : "";
    const meta = [["citation_title", p.title]];
    au.forEach((a) => meta.push(["citation_author", a]));
    meta.push(["citation_publication_date", String(p.year)]);
    if (p.type === "article") meta.push(["citation_journal_title", p.venue]);
    else if (p.type === "conference") meta.push(["citation_conference_title", p.venue]);
    else if (p.type === "chapter") meta.push(["citation_inbook_title", p.venue]);
    else if (p.type === "thesis") { meta.push(["citation_dissertation_institution", String(p.venue || "").replace(/^(Ph\.?D\.?|M\.?Sc\.?)\s*Thesis,\s*/i, "")]); }
    else if (p.type === "patent" && p.venue) meta.push(["citation_patent_number", (String(p.venue).match(/[A-Z]{0,2}\d{6,}/) || [""])[0]]);
    if (d.volume) meta.push(["citation_volume", d.volume]);
    if (d.issue) meta.push(["citation_issue", d.issue]);
    if (d.first) { meta.push(["citation_firstpage", d.first]); meta.push(["citation_lastpage", d.last]); }
    else if (d.article) meta.push(["citation_firstpage", d.article]);
    if (p.doi) meta.push(["citation_doi", p.doi]);
    if (pdf) meta.push(["citation_pdf_url", pdf]);
    meta.push(["citation_abstract_html_url", url]);
    const typeName = { article: "Journal article", conference: "Conference paper", chapter: "Book chapter", thesis: "Thesis", patent: "Patent" }[p.type] || "Publication";
    const desc = sumOf(p).en ? String(sumOf(p).en).replace(/\s+/g, " ").slice(0, 280) : `${typeName} (${p.year}) by ${au.join(", ")}${p.venue ? ". " + p.venue : ""}.`;
    const authorsHtml = au.map((a) => /^Elham(\s+T\.)?(\s+Tahsin)?\s+Yasin$/i.test(a) ? `<strong>${esc(a)}</strong>` : esc(a)).join(", ");
    const ld = { "@context": "https://schema.org", "@type": p.type === "thesis" ? "Thesis" : p.type === "chapter" ? "Chapter" : "ScholarlyArticle", headline: p.title, name: p.title,
      author: au.map((a) => ({ "@type": "Person", name: a })), datePublished: String(p.year), isPartOf: p.venue || undefined, url, sameAs: p.doi ? "https://doi.org/" + p.doi : undefined, license: p.license || undefined,
      description: sumOf(p).en || undefined, image: gaOf(p) ? SITE + gaOf(p) : undefined };
    const v = opts.version || "1";
    return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)} – Elham Tahsin Yasin</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${esc(url)}">
${meta.map(([k, val]) => `<meta name="${k}" content="${esc(val)}">`).join("\n")}
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:type" content="article">
<meta property="og:image" content="${SITE + esc(gaOf(p) || "img/og/paper/" + String(p.id).replace(/[^A-Za-z0-9_-]/g, "") + ".jpg")}">
<meta property="og:site_name" content="Dr. Elham Tahsin Yasin">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#467e5d">
<script src="../assets/theme.js?v=${esc(opts.version || "1")}"></script>
<link rel="icon" href="../img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="../assets/vendor/fonts.css">
<link rel="stylesheet" href="../assets/vendor/academicons/css/ai-site.min.css?v=${esc(v)}">
<link rel="stylesheet" href="../assets/vendor/fa/css/fa-site.min.css?v=${esc(v)}">
<link rel="stylesheet" href="../assets/style.css?v=${esc(v)}">
<link rel="stylesheet" href="../assets/dark.css?v=${esc(v)}">
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>
</head>
<body class="paper-page">
<header class="topbar"><div class="topbar-inner">
  <a class="brand" href="../index.html"><span class="brand-mark">EY</span><span class="brand-name">Elham Tahsin Yasin</span></a>
  <nav class="nav paper-nav" aria-label="Site"><a href="../publications.html">All publications</a><a href="../citations.html">Citations</a><a href="../index.html#contact">Contact</a></nav>
  <button class="theme-btn" type="button" aria-label="Dark mode" aria-pressed="false"><i class="fa-solid fa-moon" aria-hidden="true"></i></button>
</div></header>
<main class="wrap section paper-main">
  <a class="crumb" href="../publications.html"><i class="fa-solid fa-arrow-left"></i> All publications</a>
  <p class="eyebrow" style="margin-top:18px">${esc(typeName)} · ${esc(p.year)}${p.index ? " · " + esc(p.index) : ""}</p>
  <h1 class="paper-title">${esc(p.title)}</h1>
  <p class="pub-authors paper-authors">${authorsHtml}</p>
  <p class="pub-meta"><em>${esc(p.venue)}</em>${p.details ? ", " + esc(p.details) : ""}</p>
  ${p.doi ? `<p class="small">DOI: <a href="https://doi.org/${esc(p.doi)}">${esc(p.doi)}</a></p>` : ""}
  ${p.license ? `<p><span class="badge oa"><i class="fa-solid fa-lock-open"></i> Open access · ${esc(p.license)}</span></p>` : ""}
  <div class="pub-actions paper-actions">
    ${pdf ? `<a class="btn primary" href="../${esc(p.file)}"><i class="fa-solid fa-file-pdf"></i>Full text (PDF)</a>` : ""}
    ${p.doi ? `<a class="btn" href="https://doi.org/${esc(p.doi)}"><i class="ai ai-doi"></i>Publisher page</a>` : ""}
    <a class="btn" href="data:application/x-bibtex;charset=utf-8,${encodeURIComponent(bibtex(p))}" download="${esc(p.id)}.bib"><i class="fa-solid fa-file-code"></i>BibTeX</a>
    <a class="btn" href="data:application/x-research-info-systems;charset=utf-8,${encodeURIComponent(ris(p))}" download="${esc(p.id)}.ris"><i class="fa-solid fa-file-export"></i>RIS (EndNote, Zotero, Mendeley)</a>
  </div>
  ${gaHtml(p)}
  ${summaryHtml(p)}
  <h2 class="mt">How to cite</h2>
  <div class="card cite-box"><p>${esc(apa(p))}</p></div>
  <details class="metrics-box"><summary><i class="fa-solid fa-code"></i> BibTeX</summary><pre class="bib">${esc(bibtex(p))}</pre></details>
  ${!pdf && p.type !== "thesis" && p.type !== "patent" ? `<p class="muted small" style="margin-top:18px">The full text is available from the publisher. For a personal copy, please write to <a href="mailto:iyasin@sinop.edu.tr">iyasin@sinop.edu.tr</a>.</p>` : ""}
</main>
<footer class="footer"><div class="wrap"><span>© Elham Tahsin Yasin · Sinop University</span><a href="../index.html">elhamty.github.io</a></div></footer>
${/^[a-z0-9-]{2,40}$/.test(opts.goatcounter || "") ? `<script data-goatcounter="https://${opts.goatcounter}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>\n` : ""}</body>
</html>
`;
  }

  // Every page of the site, for sitemap.xml (paper pages are added to it automatically).
  const STATIC_PAGES = ["", "?lang=en", "?lang=tr", "?lang=ku", "publications.html", "citations.html", "coauthors.html", "projects.html", "demos.html", "talks.html",
    "teaching.html", "students.html", "experience.html", "certificates.html", "books.html", "art.html", "music.html", "travel.html", "cv.html"];

  const api = { STATIC_PAGES, page, bibtex, ris, apa, fileName, hasPage, parseDetails, authorsOf };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.PaperPage = api;
})(typeof window !== "undefined" ? window : this);

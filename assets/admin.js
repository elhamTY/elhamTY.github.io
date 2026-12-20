/* Admin page: edits data/content.json and uploads files straight into the GitHub repository
   through the GitHub API. The access token stays in this browser only. */
(function () {
  "use strict";
  const API = "https://api.github.com";
  const CFG_KEY = "academicSiteAdmin";
  let cfg = loadCfg();
  let oaData = null; // data/openalex.json written by the weekly GitHub Action
  let data = null, sha = null, current = "news", editing = null, filter = "";

  // ------------------------------------------------------------------ helpers
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") el.className = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "value") el.value = v;
      else if (k === "checked") el.checked = !!v;
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    return el;
  }
  const icon = (c) => h("i", { class: c });
  const $main = () => document.getElementById("main");
  function loadCfg() {
    let c = {};
    try { c = JSON.parse(localStorage.getItem(CFG_KEY) || "{}"); } catch (e) {}
    try { const s = sessionStorage.getItem(CFG_KEY + ".token"); if (s && !c.token) c.token = s; } catch (e) {}
    if (!c.owner && /\.github\.io$/.test(location.hostname)) {
      c.owner = location.hostname.split(".")[0];
      const seg = location.pathname.split("/").filter(Boolean)[0];
      c.repo = seg && seg !== "admin.html" ? seg : location.hostname;
    }
    c.branch = c.branch || "main";
    return c;
  }
  function saveCfg(remember) {
    const { token, ...rest } = cfg;
    try {
      if (remember) localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
      else { localStorage.setItem(CFG_KEY, JSON.stringify(rest)); sessionStorage.setItem(CFG_KEY + ".token", token || ""); }
    } catch (e) {}
  }
  function b64FromBytes(bytes) {
    let s = ""; const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) s += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    return btoa(s);
  }
  const b64FromText = (txt) => b64FromBytes(new TextEncoder().encode(txt));
  const textFromB64 = (b64) => new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0)));
  function fileToB64(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file); });
  }
  const today = () => new Date().toISOString().slice(0, 10);
  const slug = (s) => String(s || "file").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "file";

  async function gh(path, opts = {}) {
    const res = await fetch(API + path, {
      ...opts,
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + cfg.token, "X-GitHub-Api-Version": "2022-11-28", ...(opts.body ? { "Content-Type": "application/json" } : {}) },
    });
    if (res.status === 404 && opts.allow404) return null;
    if (!res.ok) {
      let m = res.status + " " + res.statusText;
      try { const j = await res.json(); if (j.message) m = j.message + " (" + res.status + ")"; } catch (e) {}
      const err = new Error(m); err.status = res.status; throw err;
    }
    return res.status === 204 ? null : res.json();
  }
  const repoPath = (p) => `/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${p.split("/").map(encodeURIComponent).join("/")}`;
  async function getFile(p) { return gh(repoPath(p) + "?ref=" + encodeURIComponent(cfg.branch), { allow404: true }); }
  async function putFile(p, b64, message, fileSha) {
    return gh(repoPath(p), { method: "PUT", body: JSON.stringify({ message, content: b64, branch: cfg.branch, ...(fileSha ? { sha: fileSha } : {}) }) });
  }
  async function deleteFile(p, message) {
    const f = await getFile(p); if (!f) return;
    return gh(repoPath(p), { method: "DELETE", body: JSON.stringify({ message, sha: f.sha, branch: cfg.branch }) });
  }

  async function loadContent() {
    const f = await getFile("data/content.json");
    if (!f) throw new Error("data/content.json was not found in " + cfg.owner + "/" + cfg.repo + " (branch " + cfg.branch + ").");
    let text;
    if (f.content) text = textFromB64(f.content);
    else { const blob = await gh(`/repos/${cfg.owner}/${cfg.repo}/git/blobs/${f.sha}`); text = textFromB64(blob.content); }
    data = JSON.parse(text); sha = f.sha;
    try { const o = await getFile("data/openalex.json"); oaData = o && o.content ? JSON.parse(textFromB64(o.content)) : null; } catch (e) { oaData = null; }
  }
  async function saveContent(message) {
    data.meta = data.meta || {}; data.meta.updated = today();
    const body = JSON.stringify(data, null, 1) + "\n";
    try {
      const r = await putFile("data/content.json", b64FromText(body), message, sha);
      sha = r.content.sha;
    } catch (e) {
      if (e.status === 409 || e.status === 422) {
        const f = await getFile("data/content.json"); sha = f.sha;
        const r = await putFile("data/content.json", b64FromText(body), message, sha); sha = r.content.sha;
      } else throw e;
    }
  }
  // Large photos (e.g. a book cover taken with a phone) are scaled down before upload.
  function shrinkImage(file, maxSide) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 350 * 1024) return Promise.resolve(file);
    return new Promise((resolve) => {
      const img = new Image(), url = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob((b) => resolve(b && b.size < file.size ? new File([b], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" }) : file), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(file); };
      img.src = url;
    });
  }
  async function uploadFile(file, folder, baseName) {
    if (["img/books", "img/music", "img/people"].includes(folder)) file = await shrinkImage(file, 600);
    if (folder === "img/places" || folder === "img/demos") file = await shrinkImage(file, 1200);
    if (folder === "img/art" || folder === "img/abstracts") file = await shrinkImage(file, 1800);
    const ext = (file.name.match(/\.[a-z0-9]+$/i) || [".bin"])[0].toLowerCase();
    let name = slug(baseName) + ext, p = folder + "/" + name, n = 2;
    while (await getFile(p)) { name = slug(baseName) + "-" + n++ + ext; p = folder + "/" + name; }
    await putFile(p, await fileToB64(file), "Upload " + name);
    return p;
  }

  // ------------------------------------------------------------------ paper pages (Google Scholar) + sitemap
  const PAGE_V = "20261220x";
  async function putText(p, text, message) {
    const f = await getFile(p);
    if (f && f.content && textFromB64(f.content) === text) return false;
    await putFile(p, b64FromText(text), message, f ? f.sha : undefined);
    return true;
  }
  async function writePaperPage(item) {
    if (!window.PaperPage || !window.PaperPage.hasPage(item)) return;
    await putText(window.PaperPage.fileName(item), window.PaperPage.page(item, { version: PAGE_V, goatcounter: (data.profile && data.profile.goatcounter) || "" }), "Update paper page " + item.id);
  }
  async function writeSitemap() {
    if (!window.PaperPage) return;
    const urls = window.PaperPage.STATIC_PAGES.concat(data.publications.filter(window.PaperPage.hasPage).map(window.PaperPage.fileName));
    const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls.map((u) => `  <url><loc>https://elhamty.github.io/${u}</loc><lastmod>${today()}</lastmod></url>\n`).join("") + "</urlset>\n";
    const f = await getFile("sitemap.xml");
    const strip = (x) => x.replace(/<lastmod>[^<]*<\/lastmod>/g, "");
    if (f && f.content && strip(textFromB64(f.content)) === strip(xml)) return;
    await putFile("sitemap.xml", b64FromText(xml), "Update sitemap", f ? f.sha : undefined);
  }

  // ------------------------------------------------------------------ schemas
  const IDX = ["SCI-Expanded Q1", "SCI-Expanded Q2", "SCI-Expanded Q3", "SCI-Expanded Q4", "SCI-Expanded", "SSCI", "ESCI", "Scopus", "TR indexes", "Other indexes"];
  const LIC = ["CC BY 4.0", "CC BY-SA 4.0", "CC BY-NC 4.0", "CC BY-NC-ND 4.0", "Author accepted manuscript (publisher permits posting)"];
  const S = {
    news: { title: "Latest achievements", icon: "fa-solid fa-star", hint: "Short news items shown in the “Latest achievements” box on the home page, newest first.",
      label: (x) => [txt(x.text), x.date], folder: "files/news",
      fields: [{ k: "date", t: "date", l: "Date", req: true, def: today }, { k: "text", t: "i18n", area: true, l: "What happened?", req: true },
        { k: "link", t: "text", l: "Link (optional)", help: "A web address (https://…) such as a DOI or news page. Or upload a file below." }, { k: "link", t: "file", l: "…or attach a file (PDF / image)", accept: ".pdf,image/*" }] },
    certificates: { title: "Certificates & awards", icon: "fa-solid fa-award", hint: "Awards, training certificates, language certificates and volunteering. Upload the PDF or a photo of the certificate.",
      label: (x) => [txt(x.title), [x.issuer, x.date].filter(Boolean).join(" · ")], folder: "files/certificates", announce: true,
      fields: [{ k: "category", t: "select", l: "Group", opts: [["training", "Professional training"], ["award", "Honours & awards"], ["online", "Short online courses"], ["language", "Language certificates"], ["volunteer", "Volunteering & early training"]] },
        { k: "title", t: "text", l: "Certificate / award title", req: true }, { k: "issuer", t: "text", l: "Issued by" },
        { k: "date", t: "text", l: "Date", help: "YYYY-MM-DD, YYYY-MM or YYYY", def: today }, { k: "file", t: "file", l: "Certificate file", accept: ".pdf,image/*" },
        { k: "note", t: "text", l: "Note (optional)" }] },
    publications: { title: "Publications", icon: "fa-solid fa-book", hint: "Journal articles, conference papers, book chapters, theses, patents and papers under review.",
      label: (x) => [x.title, [x.status === "review" ? "Under review" : x.type, x.year, x.venue].filter(Boolean).join(" · ")], folder: "files/papers", announce: true,
      fields: [{ k: "status", t: "select", l: "Status", opts: [["published", "Published"], ["review", "Under review"]] },
        { k: "type", t: "select", l: "Type", opts: [["article", "Journal article"], ["conference", "Conference paper"], ["chapter", "Book chapter"], ["thesis", "Thesis"], ["patent", "Patent"]] },
        { k: "year", t: "number", l: "Year", req: true, def: () => new Date().getFullYear() }, { k: "title", t: "text", l: "Title", req: true },
        { k: "authors", t: "textarea", l: "Authors", help: "As printed, e.g. Elham Tahsin Yasin, Murat Koklu" }, { k: "venue", t: "text", l: "Journal / conference / publisher" },
        { k: "details", t: "text", l: "Volume, issue, pages", help: "e.g. 26(3), 120–135" }, { k: "doi", t: "text", l: "DOI", help: "Only the DOI, e.g. 10.1007/s00521-026-12513-1" },
        { k: "url", t: "text", l: "Other link (optional)" }, { k: "index", t: "text", l: "Index", list: IDX }, { k: "license", t: "text", l: "Open-access licence", list: LIC, help: "Leave empty for subscription articles." },
        { k: "file", t: "file", l: "Full-text PDF", accept: ".pdf", gate: true },
        { k: "summary", t: "i18n", area: true, l: "Plain-language summary (optional)", help: "2–4 sentences for non-specialists: the problem, what you did, what you found and why it matters. Shown on the paper’s own page. Leave an empty line between paragraphs." },
        { k: "graphical", t: "file", l: "Graphical abstract (optional)", accept: "image/*", folder: "img/abstracts", help: "PNG or JPG, landscape works best (e.g. 1600 × 900). Shown on the paper’s page and used as the preview picture when the paper is shared." }] },
    projects: { title: "Research projects", icon: "fa-solid fa-diagram-project", label: (x) => [txt(x.title), [x.funder, x.period].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Project title", req: true }, { k: "funder", t: "text", l: "Funder", help: "e.g. TÜBİTAK 2209-A, BAP" }, { k: "number", t: "text", l: "Project number" },
        { k: "period", t: "text", l: "Period" }, { k: "role", t: "i18n", l: "Your role" }, { k: "status", t: "select", l: "Status", opts: [["ongoing", "Ongoing"], ["completed", "Completed"]] },
        { k: "desc", t: "i18n", area: true, l: "Short description" }, { k: "link", t: "text", l: "Link (optional)" }] },
    software: { title: "Software & applications", icon: "fa-solid fa-cube", label: (x) => [txt(x.name), x.link || ""],
      fields: [{ k: "name", t: "i18n", l: "Name", req: true }, { k: "desc", t: "i18n", area: true, l: "Description" }, { k: "link", t: "text", l: "Link (GitHub, DOI, store page…)" }] },
    teaching: { title: "Teaching", icon: "fa-solid fa-chalkboard-user", hint: "Courses you teach. Newest first; use the arrows to reorder.",
      label: (x) => [[x.code, txt(x.name)].filter(Boolean).join(" "), [txt(x.semester) || x.period, txt(x.department)].filter(Boolean).join(" · ")],
      fields: [{ k: "name", t: "i18n", l: "Course name", req: true, help: "English | Türkçe | کوردی" }, { k: "nameOrig", t: "text", l: "Official course name (as in the university catalogue)" },
        { k: "code", t: "text", l: "Course code", help: "e.g. BLM331" },
        { k: "semester", t: "i18n", l: "Semester", help: "e.g. 2026–2027 Spring (Feb–Jun) | 2026–2027 Bahar (Şubat–Haziran)" },
        { k: "language", t: "i18n", l: "Language of instruction" }, { k: "department", t: "i18n", l: "Department" },
        { k: "year", t: "i18n", l: "Class (year)", help: "e.g. 3rd year | 3. sınıf | قۆناغی ٣" }, { k: "org", t: "text", l: "University", def: () => "Sinop University" }] },
    experience: { title: "Experience", icon: "fa-solid fa-briefcase", label: (x) => [txt(x.role), [txt(x.org), x.start + "–" + x.end].join(" · ")],
      fields: [{ k: "start", t: "text", l: "Start year", req: true }, { k: "end", t: "text", l: "End year", help: "Write present if ongoing" }, { k: "role", t: "i18n", l: "Position", req: true },
        { k: "org", t: "text", l: "Institution" }, { k: "place", t: "text", l: "City, country" }, { k: "desc", t: "i18n", area: true, l: "Description" }] },
    education: { title: "Education", icon: "fa-solid fa-graduation-cap", label: (x) => [txt(x.degree), [txt(x.org), x.year].join(" · ")],
      fields: [{ k: "year", t: "text", l: "Year", req: true }, { k: "degree", t: "i18n", l: "Degree", req: true }, { k: "org", t: "text", l: "University" }, { k: "place", t: "text", l: "City, country" }, { k: "details", t: "i18n", area: true, l: "Details" }] },
    service: { title: "Service & volunteering", icon: "fa-solid fa-hands-holding", label: (x) => [txt(x.role), [txt(x.org), x.period].join(" · ")],
      fields: [{ k: "role", t: "i18n", l: "Role", req: true, help: "e.g. Reviewer, Editorial board member, Committee member" }, { k: "org", t: "text", l: "Journal / organisation" }, { k: "period", t: "text", l: "Period" }] },
    research: { title: "Research interests", icon: "fa-solid fa-microscope", label: (x) => [txt(x.title), ""],
      fields: [{ k: "title", t: "i18n", l: "Area", req: true }, { k: "desc", t: "i18n", area: true, l: "Description" }] },
    languages: { title: "Languages", icon: "fa-solid fa-language", label: (x) => [txt(x.name), txt(x.level)],
      fields: [{ k: "name", t: "i18n", l: "Language", req: true }, { k: "level", t: "i18n", l: "Level" }, { k: "cert", t: "text", l: "Certificates / scores" }] },
    ids: { title: "Academic IDs & profiles", icon: "fa-solid fa-id-card", label: (x) => [x.label, x.value],
      fields: [{ k: "type", t: "select", l: "Type", opts: [["orcid", "ORCID"], ["scholar", "Google Scholar"], ["scopus", "Scopus"], ["wos", "Web of Science"], ["researchgate", "ResearchGate"], ["academia", "Academia.edu"], ["linkedin", "LinkedIn"], ["yok", "YÖKSİS / YÖK Akademik"], ["trdizin", "TR Dizin"], ["pubmed", "PubMed"], ["openalex", "OpenAlex"], ["dergipark", "DergiPark"], ["university", "University profile"], ["other", "Other"]] },
        { k: "label", t: "text", l: "Label shown on the site", req: true }, { k: "value", t: "text", l: "ID / username" }, { k: "url", t: "text", l: "Link (optional)" }] },
    books: { title: "My library (books)", icon: "fa-solid fa-book", folder: "img/books",
      hint: "Books you have read. Each one appears as a spine on the wooden bookcase of the Library page; visitors click it to see the details and the cover. The spine colour follows the category unless you pick one.",
      label: (x) => [(x.status === "reading" ? "📖 " : "") + (x.title || ""), [x.author, x.language, x.status === "reading" ? "reading now" : (x.finished || x.readYear)].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "text", l: "Book title (as written on the book)", req: true }, { k: "subtitle", t: "text", l: "Subtitle (optional)" }, { k: "author", t: "text", l: "Author" }, { k: "translator", t: "text", l: "Translator (optional)" },
        { k: "status", t: "select", l: "Status", opts: [["read", "Finished — goes on the bookcase"], ["reading", "Currently reading — shown on the reading stand"]] },
        { k: "started", t: "text", l: "Date you started (optional)", help: "A year, a month (2026-12) or a date (2026-12-01)" },
        { k: "progress", t: "number", l: "How far you are, in % (for books you are reading)", help: "0–100. When you finish, set Status to Finished and add the finish date." },
        { k: "language", t: "select", l: "Language you read it in", opts: [["en", "English"], ["tr", "Turkish"], ["ku", "Kurdish"], ["ar", "Arabic"], ["fa", "Persian"], ["other", "Other"]] },
        { k: "category", t: "select", l: "Category", opts: [["novel", "Novel"], ["classics", "Classics"], ["poetry", "Poetry"], ["history", "History"], ["philosophy", "Philosophy"], ["psychology", "Psychology"], ["selfdev", "Self-development"], ["science", "Science"], ["tech", "Technology & AI"], ["biography", "Biography & memoir"], ["religion", "Religion & spirituality"], ["children", "Children & youth"], ["academic", "Academic"], ["other", "Other"]] },
        { k: "cover", t: "file", l: "Cover image", accept: "image/*", help: "A photo or picture of the front cover (JPG/PNG). Without one, a vintage cover is drawn." },
        { k: "finished", t: "text", l: "Date you finished it", help: "A year (2003), a month (2026-03) or a full date (2026-03-14)" }, { k: "pages", t: "number", l: "Pages (optional)" },
        { k: "rating", t: "select", l: "Your rating", opts: [["", "—"], ["5", "★★★★★"], ["4", "★★★★"], ["3", "★★★"], ["2", "★★"], ["1", "★"]] },
        { k: "note", t: "i18n", area: true, l: "Your notes / what you liked (optional)" }, { k: "link", t: "text", l: "Link about the book (optional)", help: "Goodreads, publisher, Wikipedia…" },
        { k: "color", t: "select", l: "Spine colour", opts: [["", "Automatic (by category)"], ["burgundy", "Burgundy"], ["forest", "Forest green"], ["navy", "Navy"], ["mustard", "Mustard"], ["teal", "Teal"], ["walnut", "Walnut brown"], ["plum", "Plum"], ["rust", "Rust"], ["olive", "Olive"], ["slate", "Slate"], ["cream", "Cream"], ["rose", "Rose"]] }] },
    coauthors: { title: "Co-authors", icon: "fa-solid fa-diagram-project", folder: "img/people",
      hint: "Everyone in your publication list appears in the network automatically. Add someone here to give them a photo, university, country, profile link or email. Write their name as it appears in your papers; put other spellings under “Other spellings”. Add a photo or email only with the person’s permission.",
      label: (x) => [x.name || "", [x.affiliation, x.countryCode].filter(Boolean).join(" · ")],
      fields: [{ k: "name", t: "text", l: "Name (as in your papers)", req: true }, { k: "aliases", t: "text", l: "Other spellings (optional)", help: "Separate with ; e.g. Murat Köklü; M. Koklu" },
        { k: "photo", t: "file", l: "Photo (optional)", accept: "image/*" }, { k: "affiliation", t: "text", l: "University / institution" },
        { k: "countryCode", t: "text", l: "Country code (2 letters)", help: "TR Türkiye, IQ Iraq, IN India, AU Australia, SA Saudi Arabia, RO Romania, DZ Algeria, FR France, PL Poland, US United States…" },
        { k: "link", t: "text", l: "Profile link", help: "Google Scholar, ORCID, university page…" }, { k: "email", t: "text", l: "Email (optional, only if public or agreed)" }] },
    travels: { title: "Places I have been", icon: "fa-solid fa-earth-europe", folder: "img/places",
      hint: "Cities for the map. Write the city and country, then press “Find on map” to fill in the coordinates.",
      label: (x) => [x.city || "", [x.country, x.type, x.when].filter(Boolean).join(" · ")],
      fields: [{ k: "city", t: "text", l: "City", req: true }, { k: "country", t: "text", l: "Country" },
        { k: "type", t: "select", l: "Type", opts: [["visited", "Visited"], ["lived", "Lived / studied / worked"], ["conference", "Conference"]] },
        { k: "when", t: "text", l: "Date (optional)", help: "e.g. 2025-10-14, 2019-06 or 2019. Full dates let the map join places of the same trip with a dotted line." },
        { k: "also", t: "text", l: "Other visit dates (optional)", help: "If you went more than once, e.g. 2009-06-23; 2018-04-02" },
        { k: "lat", t: "text", l: "Latitude" }, { k: "lng", t: "text", l: "Longitude" }, { k: "countryCode", t: "text", l: "Country code (2 letters, for the flag)" },
        { k: "note", t: "i18n", area: true, l: "Note (optional)" }, { k: "photo", t: "file", l: "Photo (optional)", accept: "image/*" }],
      extra: (form) => {
        const btn = h("button", { class: "btn", type: "button" }, icon("fa-solid fa-location-crosshairs"), "Find on map");
        const msg = h("small", { style: "margin-inline-start:10px" });
        btn.addEventListener("click", async () => {
          const v = (k) => form.querySelector(`[data-k="${k}"]`);
          const q = [v("city").value, v("country").value].filter(Boolean).join(", ");
          if (!q) { msg.textContent = "Write the city first."; return; }
          msg.textContent = "Searching…";
          try {
            const r = await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&accept-language=en&q=" + encodeURIComponent(q));
            const j = await r.json();
            if (!j.length) { msg.textContent = "Not found. Check the spelling, or type the coordinates."; return; }
            v("lat").value = (+j[0].lat).toFixed(4); v("lng").value = (+j[0].lon).toFixed(4);
            if (j[0].address && j[0].address.country_code) v("countryCode").value = j[0].address.country_code.toUpperCase();
            if (!v("country").value && j[0].address) v("country").value = j[0].address.country || "";
            msg.textContent = "Found: " + j[0].display_name;
          } catch (e) { msg.textContent = "Search failed. Type the coordinates instead."; }
        });
        return h("div", { style: "margin:4px 0 14px" }, btn, msg);
      } },
    art: { title: "My art world", icon: "fa-solid fa-palette", folder: "img/art",
      hint: "Your drawings and paintings. Canvas works get a wooden frame, paper works a white mount with a black frame. Photos are resized before upload.",
      label: (x) => [txt(x.title) || "Untitled", [x.medium, x.technique, x.year].filter(Boolean).join(" · ")],
      fields: [{ k: "image", t: "file", l: "Photo of the work", accept: "image/*", help: "Take the photo straight on, in daylight, without the frame if possible." },
        { k: "title", t: "i18n", l: "Title" }, { k: "medium", t: "select", l: "Canvas or paper", opts: [["canvas", "Canvas"], ["paper", "Paper"]] },
        { k: "technique", t: "select", l: "Technique", opts: [["", "—"], ["oil", "Oil"], ["acrylic", "Acrylic"], ["watercolor", "Watercolour"], ["gouache", "Gouache"], ["pencil", "Pencil"], ["charcoal", "Charcoal"], ["ink", "Ink"], ["pastel", "Pastel"], ["coloredpencil", "Coloured pencil"], ["mixed", "Mixed media"]] },
        { k: "size", t: "text", l: "Size (optional)", help: "e.g. 50 × 70 cm" }, { k: "year", t: "text", l: "Year" }, { k: "desc", t: "i18n", area: true, l: "About this work (optional)" }] },
    music: { title: "Record player (music)", icon: "fa-solid fa-record-vinyl", folder: "img/music",
      hint: "Your favourite songs. Paste a YouTube or Spotify link and visitors can play the song on the record player; other links open in a new tab.",
      label: (x) => [x.title || "", [x.artist, x.genre, x.year].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "text", l: "Song title", req: true }, { k: "artist", t: "text", l: "Artist / singer" }, { k: "album", t: "text", l: "Album (optional)" }, { k: "year", t: "text", l: "Year (optional)" },
        { k: "language", t: "select", l: "Language", opts: [["", "—"], ["ku", "Kurdish"], ["tr", "Turkish"], ["en", "English"], ["ar", "Arabic"], ["fa", "Persian"], ["other", "Other / instrumental"]] },
        { k: "genre", t: "text", l: "Genre (optional)", list: ["Pop", "Classical", "Folk", "Jazz", "Rock", "Instrumental", "Soundtrack", "Traditional"] },
        { k: "link", t: "text", l: "YouTube or Spotify link", help: "e.g. https://www.youtube.com/watch?v=… or https://open.spotify.com/track/…" },
        { k: "cover", t: "file", l: "Album cover (optional)", accept: "image/*", help: "Leave empty for a YouTube song: its video picture is used." }, { k: "note", t: "i18n", area: true, l: "Why you love it (optional)" }] },
    materials: { title: "Course materials", icon: "fa-solid fa-folder-open", folder: "files/materials",
      hint: "Slides, lecture notes, assignments and lab sheets for your students. Pick the course, then upload a file (PDF, PPTX, DOCX, ZIP…) or paste a link (e.g. Google Drive).",
      label: (x) => [txt(x.title), [courseName(x.course), x.type, x.date].filter(Boolean).join(" · ")],
      fields: [{ k: "course", t: "select", l: "Course", opts: () => (data.teaching || []).filter((c) => c.id).map((c) => [c.id, [c.code, txt(c.name)].filter(Boolean).join(" · ")]).concat([["other", "Other / general"]]) },
        { k: "title", t: "i18n", l: "Title", req: true, help: "e.g. Week 3 – Image filtering | 3. Hafta – Görüntü filtreleme" },
        { k: "type", t: "select", l: "Type", opts: [["slides", "Slides"], ["notes", "Lecture notes"], ["assignment", "Assignment"], ["exam", "Exam / quiz"], ["lab", "Lab sheet"], ["other", "Other"]] },
        { k: "date", t: "date", l: "Date", def: today }, { k: "file", t: "file", l: "File", accept: ".pdf,.ppt,.pptx,.doc,.docx,.xls,.xlsx,.zip,.ipynb,.py,.m,image/*" },
        { k: "link", t: "text", l: "…or a link instead of a file", help: "https://… (Google Drive, GitHub, YouTube…)" }] },
    supervision: { title: "Student supervision", icon: "fa-solid fa-user-graduate", hint: "Thesis students and student projects you supervise (e.g. TÜBİTAK 2209-A). Until you add one, the section shows a “will be listed here” note. Student names are optional — add them only with the student’s consent.",
      label: (x) => [txt(x.title), [x.program, x.period, x.status].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Project / thesis title", req: true }, { k: "program", t: "text", l: "Programme", help: "e.g. TÜBİTAK 2209-A, MSc thesis, Graduation project" },
        { k: "role", t: "i18n", l: "Your role", help: "e.g. Advisor | Danışman | ڕاوێژکار" }, { k: "student", t: "text", l: "Student (optional)" }, { k: "period", t: "text", l: "Period", help: "e.g. 2026–2027" },
        { k: "status", t: "select", l: "Status", opts: [["ongoing", "Ongoing"], ["evaluation", "Application under evaluation"], ["completed", "Completed"]] }] },
    students: { title: "For students: page text", icon: "fa-solid fa-user-graduate", single: true,
      hint: "The text on the “For students” page. Fill in what you like; empty parts show “Will be added soon”. In the bigger boxes, start a line with “-” for a bullet list or “1.” for numbered steps; leave an empty line between paragraphs.",
      fields: [{ k: "intro", t: "i18n", area: true, l: "Welcome text (top of the page)", help: "e.g. who you are looking for and what kind of research you do with students" },
        { k: "lookFor", t: "i18n", area: true, l: "What I look for in students", help: "e.g. - Basic Python\n- Interest in image processing\n- Curiosity and regular work" },
        { k: "apply", t: "i18n", area: true, l: "How to apply", help: "e.g. 1. Read the topics\n2. Send me an email with your CV and transcript\n3. We meet to talk about the project" },
        { k: "officeHours", t: "i18n", area: true, l: "Office hours", help: "e.g. Tuesday 14:00–16:00, Thursday 10:00–12:00" },
        { k: "room", t: "text", l: "Office / room (optional)", help: "e.g. Engineering Faculty, Room B-214" },
        { k: "booking", t: "text", l: "Booking link (optional)", help: "A Google Calendar / Calendly link where students can pick a meeting time" }] },
    studentTopics: { title: "For students: topics", icon: "fa-solid fa-lightbulb",
      hint: "Project and thesis topics you offer. They appear as cards on the “For students” page. Set the status to “Taken” when a student starts it.",
      label: (x) => [txt(x.title), [x.level, x.status].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Topic title", req: true },
        { k: "level", t: "select", l: "For", opts: [["undergrad", "Undergraduate project"], ["2209a", "TÜBİTAK 2209-A"], ["msc", "MSc thesis"], ["phd", "PhD thesis"], ["intern", "Internship"], ["any", "Any level"]] },
        { k: "status", t: "select", l: "Status", opts: [["open", "Open"], ["taken", "Taken"], ["soon", "Soon"]] },
        { k: "desc", t: "i18n", area: true, l: "Short description" }, { k: "skills", t: "text", l: "Useful skills (optional)", help: "e.g. Python, PyTorch, OpenCV" },
        { k: "link", t: "text", l: "Link for details (optional)" }] },
    talks: { title: "Talks & presentations", icon: "fa-solid fa-microphone-lines", folder: "files/talks",
      hint: "Invited talks, conference presentations, posters and seminars. They appear on the “Talks & awards” page, newest first. Upload the slides (PDF is best) or paste a link.",
      label: (x) => [txt(x.title), [x.type, x.event, x.date].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Title of the talk", req: true },
        { k: "type", t: "select", l: "Type", opts: [["oral", "Oral presentation"], ["invited", "Invited talk"], ["keynote", "Keynote"], ["poster", "Poster"], ["seminar", "Seminar"], ["workshop", "Workshop / tutorial"], ["panel", "Panel"], ["other", "Other"]] },
        { k: "event", t: "text", l: "Event / conference", help: "e.g. 7th International Conference on … (ICAIAME 2026)" },
        { k: "place", t: "text", l: "City, country (or Online)" }, { k: "date", t: "text", l: "Date", help: "YYYY-MM-DD, YYYY-MM or YYYY", def: today },
        { k: "slides", t: "file", l: "Slides (PDF/PPTX, optional)", accept: ".pdf,.ppt,.pptx" }, { k: "slidesLink", t: "text", l: "…or a link to the slides", help: "Google Drive, SlideShare, Zenodo…" },
        { k: "video", t: "text", l: "Video link (optional)", help: "YouTube or recording link" },
        { k: "paper", t: "select", l: "Related paper (optional)", opts: () => [["", "—"]].concat((data.publications || []).filter((p) => p.id && p.status !== "review").map((p) => [p.id, p.year + " · " + String(p.title).slice(0, 90)])) },
        { k: "link", t: "text", l: "Event page link (optional)" }, { k: "desc", t: "i18n", area: true, l: "Short note (optional)" }] },
    grants: { title: "Grants & scholarships", icon: "fa-solid fa-hand-holding-dollar",
      hint: "Research grants, travel grants and scholarships. Shown on the “Talks & awards” page. (Funded research projects go under “Research projects”; honours and awards are taken from your certificates in the group “Honours & awards”.)",
      label: (x) => [txt(x.title), [x.funder, x.year].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Grant / scholarship", req: true }, { k: "funder", t: "text", l: "Given by", help: "e.g. TÜBİTAK, YTB, Erasmus+" },
        { k: "year", t: "text", l: "Year or period" }, { k: "role", t: "i18n", l: "Your role (optional)", help: "e.g. Recipient | Principal investigator" },
        { k: "link", t: "text", l: "Link (optional)" }, { k: "note", t: "i18n", l: "Note (optional)" }] },
    demos: { title: "Model demos", icon: "fa-solid fa-flask-vial", folder: "img/demos",
      hint: "Interactive demos of your models (for example a Hugging Face Space with Gradio). Paste the Space address, e.g. https://huggingface.co/spaces/elhamty/dental-implant-yolo — visitors press “Try it” and use it inside your site. Set the status to “Coming soon” while you are still building it.",
      label: (x) => [txt(x.title), [x.status === "soon" ? "coming soon" : "live", x.space].filter(Boolean).join(" · ")],
      fields: [{ k: "title", t: "i18n", l: "Demo title", req: true, help: "e.g. Dental implant classifier (YOLO11)" },
        { k: "status", t: "select", l: "Status", opts: [["live", "Live"], ["soon", "Coming soon"]] },
        { k: "space", t: "text", l: "Hugging Face Space link (or other demo link)", help: "https://huggingface.co/spaces/USER/NAME — also works with *.hf.space, *.gradio.live and *.streamlit.app" },
        { k: "image", t: "file", l: "Picture for the card (optional)", accept: "image/*", help: "e.g. an example image with the model’s prediction drawn on it" },
        { k: "desc", t: "i18n", area: true, l: "What it does / how to use it", help: "e.g. Upload a panoramic radiograph; the model marks each implant and names its brand." },
        { k: "tags", t: "text", l: "Tags (optional)", help: "Separate with commas, e.g. YOLO11, Dental, Object detection" },
        { k: "paper", t: "select", l: "Related paper (optional)", opts: () => [["", "—"]].concat((data.publications || []).filter((p) => p.id && p.status !== "review").map((p) => [p.id, p.year + " · " + String(p.title).slice(0, 90)])) },
        { k: "github", t: "text", l: "Code link (optional)", help: "GitHub repository" }, { k: "dataset", t: "text", l: "Dataset link (optional)" }] },
    datasets: { title: "Datasets", icon: "fa-solid fa-database", hint: "Public datasets you created (Mendeley Data, Zenodo, Kaggle…). Until you add one, the Datasets section shows a “will be shared here” note.",
      label: (x) => [txt(x.name), x.doi || x.link || ""],
      fields: [{ k: "name", t: "i18n", l: "Dataset name", req: true }, { k: "desc", t: "i18n", area: true, l: "Short description" }, { k: "doi", t: "text", l: "Dataset DOI", help: "e.g. 10.17632/xxxxxxxxxx.1" },
        { k: "link", t: "text", l: "Link", help: "https://data.mendeley.com/… , https://zenodo.org/… , https://www.kaggle.com/…" }, { k: "license", t: "text", l: "Licence", list: ["CC BY 4.0", "CC BY-NC 4.0", "CC0 1.0"] },
        { k: "paper", t: "text", l: "Related paper (optional)" }] },
    citationsByYear: { title: "Citations per year (chart)", icon: "fa-solid fa-chart-simple", hint: "Values for the “Citations per year” chart. Write the source under Profile (e.g. OpenAlex or Google Scholar) and use one source for all years. The “Publications per year” chart is counted automatically.",
      label: (x) => [String(x.year), (x.cites || 0) + " citations"],
      fields: [{ k: "year", t: "number", l: "Year", req: true, def: () => new Date().getFullYear() }, { k: "cites", t: "number", l: "Citations received in that year", req: true }] },
    citationMetrics: { title: "Citation metrics", icon: "fa-solid fa-chart-column", hint: "Numbers per database, shown in the “Citation metrics by database” table. Update the date under Profile when you refresh them.",
      label: (x) => [x.db, [x.pubs && x.pubs + " publications", x.cites && x.cites + " citations", x.h && "h " + x.h].filter(Boolean).join(" · ")],
      fields: [{ k: "db", t: "text", l: "Database", req: true }, { k: "pubs", t: "text", l: "Publications" }, { k: "cites", t: "text", l: "Citations" }, { k: "h", t: "text", l: "h-index" }, { k: "i10", t: "text", l: "i10-index" },
        { k: "self", t: "text", l: "Self-citations (optional)", help: "Scopus: Citation overview → “Exclude self citations”. Web of Science: Citation report. Shown on the Citations page." }] },
  };
  const courseName = (id) => { const c = (data.teaching || []).find((x) => x.id === id); return c ? (c.code || txt(c.name)) : (id === "other" ? "Other" : ""); };
  const txt = (v) => (v && typeof v === "object" ? (v.en || v.tr || v.ku || "") : (v || ""));

  // ------------------------------------------------------------------ views
  function sidebar() {
    const side = document.getElementById("side"); side.replaceChildren();
    if (!data) return;
    const mk = (key, title, ic, n) => h("button", { class: current === key ? "on" : "", onclick: () => { current = key; editing = null; filter = ""; render(); } }, icon(ic), title, n != null ? h("span", { class: "n" }, n) : null);
    side.append(mk("news", S.news.title, S.news.icon, data.news.length), mk("certificates", S.certificates.title, S.certificates.icon, data.certificates.length),
      mk("publications", S.publications.title, S.publications.icon, data.publications.length), h("hr"));
    ["coauthors", "books", "art", "music", "travels", "teaching", "materials", "supervision", "studentTopics", "students", "projects", "datasets", "demos", "talks", "grants", "software", "experience", "education", "service", "research", "languages", "ids", "citationMetrics", "citationsByYear"].forEach((k) => side.append(mk(k, S[k].title, S[k].icon, S[k].single ? null : (data[k] || []).length)));
    side.append(h("hr"), mk("profile", "Profile, photo & contact", "fa-solid fa-user", null), mk("settings", "Connection settings", "fa-solid fa-gear", null));
  }
  function render() { sidebar(); const m = $main(); m.replaceChildren(); if (!data || current === "settings") return renderConnect(m); if (current === "profile") return renderProfile(m); if (S[current] && S[current].single) return renderSingle(m); editing ? renderForm(m) : renderList(m); }

  function flash(m, kind, text) { const d = h("div", { class: "msg " + kind }, text); m.prepend(d); if (kind === "ok") setTimeout(() => d.remove(), 9000); return d; }
  let pendingMsg = null;

  function renderConnect(m) {
    m.append(h("h2", {}, "Connect to your GitHub site"),
      h("p", { class: "hint" }, "This page saves your changes directly into your website’s GitHub repository. You only need to do this once on each computer."));
    const owner = h("input", { type: "text", value: cfg.owner || "", placeholder: "your GitHub username" });
    const repo = h("input", { type: "text", value: cfg.repo || "", placeholder: "e.g. elhamyasin.github.io" });
    const branch = h("input", { type: "text", value: cfg.branch || "main" });
    const token = h("input", { type: "password", value: cfg.token || "", placeholder: "github_pat_…", autocomplete: "off" });
    const remember = h("input", { type: "checkbox", checked: true });
    const status = h("div");
    const go = h("button", { class: "btn primary", onclick: async () => {
      cfg = { owner: owner.value.trim(), repo: repo.value.trim(), branch: branch.value.trim() || "main", token: token.value.trim() };
      status.replaceChildren(h("div", { class: "msg info" }, icon("fa-solid fa-spinner spin"), " Connecting…"));
      try { await loadContent(); saveCfg(remember.checked); current = "news"; render(); }
      catch (e) { status.replaceChildren(h("div", { class: "msg err" }, "Could not connect: " + e.message)); }
    } }, icon("fa-solid fa-plug"), "Connect");
    m.append(h("div", { class: "card" },
      h("label", { class: "f" }, h("span", {}, "GitHub username"), owner),
      h("label", { class: "f" }, h("span", {}, "Repository name"), repo),
      h("label", { class: "f" }, h("span", {}, "Branch"), branch),
      h("label", { class: "f" }, h("span", {}, "Access token"), token, h("small", {}, "Kept only in this browser. Never share it or paste it anywhere else.")),
      h("label", { class: "row", style: "margin-bottom:14px" }, remember, "Remember me on this computer (untick on shared computers)"),
      status, go,
      cfg.token ? h("button", { class: "btn danger", style: "margin-inline-start:8px", onclick: () => { try { localStorage.removeItem(CFG_KEY); sessionStorage.removeItem(CFG_KEY + ".token"); } catch (e) {} cfg = loadCfg(); cfg.token = ""; data = null; render(); } }, icon("fa-solid fa-right-from-bracket"), "Sign out / forget token") : null));
    m.append(h("div", { class: "card" }, h("b", {}, "How to create the access token (once)"),
      h("ol", { class: "steps" },
        h("li", {}, "On GitHub, open Settings → Developer settings → Personal access tokens → Fine-grained tokens → Generate new token."),
        h("li", {}, "Repository access: choose “Only select repositories” and pick your website repository."),
        h("li", {}, "Permissions → Repository permissions → Contents: “Read and write”."),
        h("li", {}, "Set an expiry date (e.g. 1 year), generate, copy the token and paste it above."))));
  }

  function renderList(m) {
    const s = S[current], arr = data[current] || (data[current] = []);
    m.append(h("h2", {}, s.title), s.hint ? h("p", { class: "hint" }, s.hint) : h("p", { class: "hint" }, " "));
    if (pendingMsg) { flash(m, pendingMsg[0], pendingMsg[1]); pendingMsg = null; }
    const search = h("input", { type: "text", placeholder: "Filter…", value: filter, oninput: (e) => { filter = e.target.value; draw(); } });
    const rebuild = current === "publications" && window.PaperPage ? h("button", { class: "btn", title: "Re-creates the page of every publication (used by Google Scholar) and the sitemap", onclick: async () => {
      const list = data.publications.filter(window.PaperPage.hasPage); let n = 0;
      const note = flash(m, "info", "Updating paper pages… 0 / " + list.length);
      try {
        for (const p of list) { await writePaperPage(p); note.textContent = "Updating paper pages… " + (++n) + " / " + list.length; }
        await writeSitemap(); note.remove(); flash(m, "ok", "All " + list.length + " paper pages and the sitemap are up to date.");
      } catch (e) { note.remove(); flash(m, "err", "Stopped: " + e.message); }
    } }, icon("fa-solid fa-rotate"), "Update paper pages") : null;
    m.append(h("div", { class: "toolbar" }, h("button", { class: "btn primary", onclick: () => { editing = { index: -1, item: {} }; render(); } }, icon("fa-solid fa-plus"), "Add new"), rebuild, arr.length > 8 ? search : null));
    if (current === "publications") oaNotice(m);
    const ul = h("ul", { class: "items" }); m.append(ul);
    function draw() {
      ul.replaceChildren();
      arr.forEach((item, i) => {
        const [a, b] = s.label(item);
        if (filter && !(a + " " + b).toLowerCase().includes(filter.toLowerCase())) return;
        const fileRef = item.file || (current === "news" && /^files\//.test(item.link || "") ? item.link : "");
        ul.append(h("li", {}, h("div", { class: "lbl" }, h("b", {}, a || "(untitled)"), h("small", {}, b || ""), fileRef ? h("small", {}, "  ·  ", icon("fa-solid fa-paperclip"), " file") : null),
          h("button", { class: "btn sm", title: "Move up", disabled: i === 0, onclick: () => move(i, -1) }, icon("fa-solid fa-arrow-up")),
          h("button", { class: "btn sm", title: "Move down", disabled: i === arr.length - 1, onclick: () => move(i, 1) }, icon("fa-solid fa-arrow-down")),
          h("button", { class: "btn sm", onclick: () => { editing = { index: i, item: JSON.parse(JSON.stringify(item)) }; render(); } }, icon("fa-solid fa-pen"), "Edit"),
          h("button", { class: "btn sm danger", onclick: () => remove(i) }, icon("fa-solid fa-trash"))));
      });
      if (!ul.children.length) ul.append(h("li", {}, h("span", { class: "lbl" }, h("small", {}, "Nothing here yet."))));
    }
    draw();
    async function move(i, d) {
      const [x] = arr.splice(i, 1); arr.splice(i + d, 0, x);
      await withBusy(m, () => saveContent("Reorder " + current)); render();
    }
    async function remove(i) {
      const item = arr[i], [a] = s.label(item);
      if (!confirm("Delete “" + a + "” from your site?")) return;
      const f = item.file || (current === "news" && /^files\//.test(item.link || "") ? item.link : "");
      const delFile = f && confirm("Also delete the attached file (" + f + ") from the website?");
      arr.splice(i, 1);
      await withBusy(m, async () => {
        if (delFile) await deleteFile(f, "Delete " + f);
        await saveContent("Delete item from " + current);
        if (current === "publications" && window.PaperPage && item.id) { await deleteFile(window.PaperPage.fileName(item), "Remove paper page " + item.id); await writeSitemap(); }
      }, "Deleted. The live site updates in about a minute.");
      render();
    }
  }

  // Papers OpenAlex knows that are not on the site yet (found by the weekly update).
  function oaNotice(m) {
    if (!oaData || !Array.isArray(oaData.notOnSite)) return;
    const ignore = new Set(((data.meta && data.meta.oaIgnore) || []).map(String));
    const list = oaData.notOnSite.filter((w) => !ignore.has(w.doi || w.title));
    if (!list.length) return;
    const TYPE = { article: "article", "proceedings-article": "conference", "book-chapter": "chapter", dissertation: "thesis", patent: "patent", review: "article", preprint: "article" };
    const box = h("div", { class: "card oa-box" }, h("b", {}, icon("fa-solid fa-magnifying-glass"), " OpenAlex found " + list.length + " work" + (list.length > 1 ? "s" : "") + " that " + (list.length > 1 ? "are" : "is") + " not on your site yet"),
      h("p", { class: "hint", style: "margin:4px 0 10px" }, "Checked on " + (oaData.updated || "?") + ". Add the ones that are yours; press “Not mine / hide” for the others (e.g. duplicates or someone with the same name)."));
    list.forEach((w) => {
      const rev = w.reviewId && data.publications.find((p) => p.id === w.reviewId);
      const add = h("button", { class: "btn sm primary", onclick: () => {
        if (rev) { const i = data.publications.indexOf(rev); editing = { index: i, item: { ...JSON.parse(JSON.stringify(rev)), status: "published", doi: w.doi || rev.doi, year: w.year || rev.year, venue: w.venue || rev.venue } }; }
        else editing = { index: -1, item: { status: "published", type: TYPE[w.type] || "article", year: w.year, title: w.title, authors: w.authors, venue: w.venue, doi: w.doi } };
        render(); window.scrollTo(0, 0);
      } }, icon(rev ? "fa-solid fa-check" : "fa-solid fa-plus"), rev ? "Mark my “under review” paper as published" : "Add to my publications");
      const hide = h("button", { class: "btn sm", onclick: async () => {
        data.meta = data.meta || {}; data.meta.oaIgnore = (data.meta.oaIgnore || []).concat([w.doi || w.title]);
        await withBusy(m, () => saveContent("Hide OpenAlex suggestion")); render();
      } }, "Not mine / hide");
      box.append(h("div", { class: "oa-item" }, h("div", {}, h("b", {}, w.title), h("small", {}, [w.year, w.venue, w.doi && "doi:" + w.doi].filter(Boolean).join(" · "))), h("div", { class: "oa-acts" }, add, hide)));
    });
    m.append(box);
  }

  async function withBusy(m, fn, okText) {
    const note = flash(m, "info", "Saving…");
    try { await fn(); note.remove(); if (okText) pendingMsg = ["ok", okText]; return true; }
    catch (e) { note.remove(); flash(m, "err", "Not saved: " + e.message); return false; }
  }

  function fieldControl(f, item, files) {
    const val = item[f.k];
    if (f.t === "i18n") {
      const v = val && typeof val === "object" ? val : { en: val || "", tr: "", ku: "" };
      const mk = (lng, lab, dir) => {
        const c = f.area ? h("textarea", { dir }) : h("input", { type: "text", dir });
        c.value = v[lng] || ""; c.dataset.k = f.k; c.dataset.lng = lng;
        return h("div", {}, h("div", { class: "l" }, lab), c);
      };
      return h("div", { class: "i18n" }, mk("en", "English", "ltr"), mk("tr", "Türkçe", "ltr"), mk("ku", "کوردی", "rtl"));
    }
    if (f.t === "select") {
      const opts = typeof f.opts === "function" ? f.opts() : f.opts;
      const s = h("select", {}, opts.map(([v, l]) => h("option", { value: v }, l)));
      s.value = val || (opts[0] && opts[0][0]) || ""; s.dataset.k = f.k; return s;
    }
    if (f.t === "file") {
      const cur = item[f.k] && /^(files|img)\//.test(item[f.k]) ? item[f.k] : "";
      const inp = h("input", { type: "file", accept: f.accept || "" });
      inp.addEventListener("change", () => { files[f.k] = inp.files[0] || null; });
      const box = h("div", { class: "file-box" }, cur ? h("div", { class: "cur" }, "Current file: ", h("a", { href: cur, target: "_blank", rel: "noopener" }, cur), "  ",
        h("button", { class: "btn sm danger", type: "button", onclick: (e) => { files.__remove = files.__remove || {}; files.__remove[f.k] = cur; e.target.closest(".cur").replaceChildren("File will be removed when you save."); } }, "Remove")) : null);
      if (f.gate) {
        const chk = h("input", { type: "checkbox" }); inp.disabled = true;
        chk.addEventListener("change", () => { inp.disabled = !chk.checked; if (!chk.checked) { inp.value = ""; files[f.k] = null; } });
        box.append(h("div", { class: "gate" }, h("label", { class: "row" }, chk, h("span", {}, "I may share this PDF publicly: the article is open access (Creative Commons licence) or the publisher allows posting this version.")),
          h("div", { style: "margin-top:6px" }, "Subscription articles: leave the PDF out. Visitors will use the DOI link to the publisher instead.")));
      }
      box.append(inp); return box;
    }
    const type = f.t === "number" ? "number" : f.t === "date" ? "date" : "text";
    const c = f.t === "textarea" ? h("textarea", {}) : h("input", { type, list: f.list ? "dl-" + f.k : null });
    c.value = val != null ? val : (f.def && editing.index === -1 ? f.def() : ""); c.dataset.k = f.k;
    return f.list ? h("div", {}, c, h("datalist", { id: "dl-" + f.k }, f.list.map((o) => h("option", { value: o })))) : c;
  }

  function collect(form, base) {
    const out = { ...base };
    form.querySelectorAll("[data-k]").forEach((el) => {
      const k = el.dataset.k;
      if (el.dataset.lng) { if (typeof out[k] !== "object" || out[k] === null) out[k] = {}; out[k][el.dataset.lng] = el.value.trim(); }
      else if (el.type === "number") out[k] = el.value ? Number(el.value) : "";
      else out[k] = el.value.trim();
    });
    return out;
  }

  function renderForm(m) {
    const s = S[current], files = {}, isNew = editing.index === -1;
    m.append(h("h2", {}, (isNew ? "Add to " : "Edit · ") + s.title));
    const form = h("form", { class: "card", onsubmit: (e) => e.preventDefault() });
    s.fields.forEach((f) => form.append(h("label", { class: "f" }, h("span", {}, f.l + (f.req ? " *" : "")), fieldControl(f, editing.item, files), f.help ? h("small", {}, f.help) : null)));
    if (s.extra) form.append(s.extra(form));
    let announce = null;
    if (s.announce && isNew) { announce = h("input", { type: "checkbox", checked: true }); form.append(h("label", { class: "row", style: "margin:6px 0 16px" }, announce, "Also announce it in “Latest achievements”")); }
    const save = h("button", { class: "btn primary", type: "button" }, icon("fa-solid fa-floppy-disk"), "Save");
    const cancel = h("button", { class: "btn", type: "button", style: "margin-inline-start:8px", onclick: () => { editing = null; render(); } }, "Cancel");
    form.append(save, cancel); m.append(form);

    save.addEventListener("click", async () => {
      const item = collect(form, editing.item);
      const missing = s.fields.filter((f) => f.req && f.t !== "file").filter((f) => { const v = item[f.k]; return f.t === "i18n" ? !(v && (v.en || v.tr || v.ku)) : (v === "" || v == null); });
      if (missing.length) { flash(m, "err", "Please fill in: " + missing.map((f) => f.l).join(", ")); return; }
      save.disabled = true;
      const ok = await withBusy(m, async () => {
        for (const [k, p] of Object.entries(files.__remove || {})) { await deleteFile(p, "Delete " + p); if (item[k] === p) item[k] = ""; }
        for (const f of s.fields.filter((f) => f.t === "file")) {
          const file = files[f.k]; if (!file) continue;
          if (file.size > 25 * 1024 * 1024) throw new Error("The file is larger than 25 MB. Please compress it first.");
          const base = (item.year || (item.date || today()).slice(0, 4)) + "-" + (txt(item.title) || txt(item.text) || file.name.replace(/\.[^.]+$/, ""));
          item[f.k] = await uploadFile(file, f.folder || (current === "materials" ? s.folder + "/" + slug(item.course || "general") : (s.folder || "files/uploads")), f.folder === "img/abstracts" ? "ga-" + (item.id || base) : base);
        }
        if (!item.id && (current === "publications" || current === "certificates")) item.id = (current[0]) + Date.now().toString(36);
        if (!item.id && current === "teaching") item.id = "c-" + Date.now().toString(36);
        if (current === "certificates" || current === "publications") { if (!item.title) item.title = ""; }
        const arr = data[current];
        if (isNew) {
          if (["news", "publications", "certificates", "teaching", "materials", "supervision", "datasets", "books", "art", "music", "talks", "grants", "demos"].includes(current)) arr.unshift(item); else arr.push(item);
        } else arr[editing.index] = item;
        if (announce && announce.checked) data.news.unshift(makeNews(current, item));
        await saveContent((isNew ? "Add to " : "Update ") + current + ": " + (txt(item.title) || txt(item.name) || txt(item.text) || "").slice(0, 60));
        if (current === "publications") {
          if (window.PaperPage && !window.PaperPage.hasPage(item) && item.id) await deleteFile(window.PaperPage.fileName(item), "Remove paper page " + item.id);
          await writePaperPage(item); await writeSitemap();
        }
      }, "Saved. The live site updates in about a minute (refresh the page to see it).");
      save.disabled = false;
      if (ok) { editing = null; render(); }
    });
  }

  // One block of text (not a list), e.g. the "For students" page.
  function renderSingle(m) {
    const s = S[current], key = current, files = {};
    const obj = data[key] && typeof data[key] === "object" && !Array.isArray(data[key]) ? data[key] : {};
    m.append(h("h2", {}, s.title), h("p", { class: "hint" }, s.hint || " "));
    if (pendingMsg) { flash(m, pendingMsg[0], pendingMsg[1]); pendingMsg = null; }
    const prev = editing; editing = { index: 0, item: obj };
    const form = h("form", { class: "card", onsubmit: (e) => e.preventDefault() });
    s.fields.forEach((f) => form.append(h("label", { class: "f" }, h("span", {}, f.l), fieldControl(f, obj, files), f.help ? h("small", { style: "white-space:pre-line" }, f.help.replace(/\\n/g, "\n")) : null)));
    editing = prev;
    const save = h("button", { class: "btn primary", type: "button" }, icon("fa-solid fa-floppy-disk"), "Save");
    form.append(save); m.append(form);
    save.addEventListener("click", async () => {
      save.disabled = true;
      const ok = await withBusy(m, async () => {
        const item = collect(form, obj);
        for (const [k, p] of Object.entries(files.__remove || {})) { await deleteFile(p, "Delete " + p); item[k] = ""; }
        for (const f of s.fields.filter((f) => f.t === "file")) { const file = files[f.k]; if (file) item[f.k] = await uploadFile(file, s.folder || "files/uploads", key + "-" + today()); }
        data[key] = item;
        await saveContent("Update " + key);
      }, "Saved. The live site updates in about a minute.");
      save.disabled = false; if (ok) render();
    });
  }

  function makeNews(kind, x) {
    const t = txt(x.title);
    if (kind === "publications") {
      const rev = x.status === "review";
      return { date: today(), link: x.doi ? "https://doi.org/" + x.doi : (x.file || x.url || ""),
        text: rev ? { en: "New manuscript submitted: " + t, tr: "Yeni makale gönderildi: " + t, ku: "توێژینەوەیەکی نوێ نێردرا: " + t }
                  : (x.venue ? { en: "New publication in " + x.venue + ": " + t, tr: x.venue + " yayınında yeni çalışma: " + t, ku: "بڵاوکراوەیەکی نوێ لە " + x.venue + ": " + t }
                           : { en: "New publication: " + t, tr: "Yeni yayın: " + t, ku: "بڵاوکراوەیەکی نوێ: " + t }) };
    }
    const iss = x.issuer ? " (" + x.issuer + ")" : "";
    if (x.category === "award") return { date: x.date && x.date.length === 10 ? x.date : today(), link: x.file || "", text: { en: "Received an award: " + t + iss, tr: "Ödül aldı: " + t + iss, ku: "خەڵاتێکی وەرگرت: " + t + iss } };
    return { date: x.date && x.date.length === 10 ? x.date : today(), link: x.file || "", text: { en: "New certificate: " + t + iss, tr: "Yeni sertifika: " + t + iss, ku: "بڕوانامەیەکی نوێ: " + t + iss } };
  }

  function renderProfile(m) {
    const p = data.profile, files = {};
    m.append(h("h2", {}, "Profile, photo & contact"), h("p", { class: "hint" }, "Name, title, biography, photo, CV, contact details and research keywords."));
    if (pendingMsg) { flash(m, pendingMsg[0], pendingMsg[1]); pendingMsg = null; }
    const F = [{ k: "photo", t: "file", l: "Profile photo (square JPG/PNG)", accept: "image/*" }, { k: "cv", t: "file", l: "Your own CV PDF (optional)", accept: ".pdf", help: "Leave empty: the site builds the CV PDF by itself (English, Turkish, Kurdish) a few minutes after every change. Upload a file only if you want visitors to get your own CV instead." },
      { k: "name", t: "text", l: "Name (Latin letters)" }, { k: "nameKu", t: "text", l: "Name in Kurdish" }, { k: "prefix", t: "i18n", l: "Prefix" }, { k: "title", t: "i18n", l: "Academic title" },
      { k: "department", t: "i18n", l: "Department" }, { k: "faculty", t: "i18n", l: "Faculty" }, { k: "university", t: "i18n", l: "University" }, { k: "location", t: "i18n", l: "City, country" },
      { k: "bio", t: "i18n", area: true, l: "Biography" }, { k: "goatcounter", t: "text", l: "GoatCounter code (visitor statistics, optional)", help: "1) Create a free account at https://www.goatcounter.com/signup and choose a code, e.g. elhamty. 2) Write only the code here and save. 3) Your statistics (pages, countries, devices) are then at https://CODE.goatcounter.com. No cookies are used, so no cookie banner is needed." },
      { k: "email", t: "text", l: "Email 1" }, { k: "email2", t: "text", l: "Email 2" }, { k: "phone", t: "text", l: "Office phone" }, { k: "office", t: "textarea", l: "Postal address" }];
    const prev = editing; editing = { index: 0, item: p };
    const form = h("form", { class: "card", onsubmit: (e) => e.preventDefault() });
    F.forEach((f) => form.append(h("label", { class: "f" }, h("span", {}, f.l), fieldControl(f, p, files), f.help ? h("small", {}, f.help) : null)));
    const kw = h("textarea", { style: "min-height:150px" }); kw.value = (p.keywords || []).map((k) => [k.en, k.tr, k.ku].join(" | ")).join("\n");
    form.append(h("label", { class: "f" }, h("span", {}, "Research keywords"), kw, h("small", {}, "One per line: English | Türkçe | کوردی")));
    const hi = h("input", { type: "text", value: (data.metrics && data.metrics.hIndex) || "" });
    form.append(h("label", { class: "f" }, h("span", {}, "h-index shown on the home page"), hi));
    const hs = h("input", { type: "text", value: (data.metrics && data.metrics.hIndexSource) || "" });
    form.append(h("label", { class: "f" }, h("span", {}, "Source of that h-index"), hs, h("small", {}, "e.g. Google Scholar")));
    const ao = h("input", { type: "date", value: (data.metrics && data.metrics.asOf) || "" });
    form.append(h("label", { class: "f" }, h("span", {}, "Citation metrics last checked on"), ao));
    const cs = h("input", { type: "text", value: (data.metrics && data.metrics.chartSource) || "" });
    form.append(h("label", { class: "f" }, h("span", {}, "Source of the “Citations per year” chart"), cs, h("small", {}, "e.g. OpenAlex or Google Scholar")));
    const sk = h("textarea", {}); sk.value = (data.skills || []).join("\n");
    form.append(h("label", { class: "f" }, h("span", {}, "Technical skills (one per line)"), sk));
    editing = prev;
    const save = h("button", { class: "btn primary", type: "button" }, icon("fa-solid fa-floppy-disk"), "Save profile");
    form.append(save); m.append(form);
    save.addEventListener("click", async () => {
      save.disabled = true;
      const ok = await withBusy(m, async () => {
        const np = collect(form, p);
        for (const [k, path] of Object.entries(files.__remove || {})) { await deleteFile(path, "Delete " + path); np[k] = ""; }
        if (files.photo) np.photo = await uploadFile(await shrinkImage(files.photo, 800), "img", "photo-" + today());
        if (files.cv) np.cv = await uploadFile(files.cv, "files/cv", "cv-" + today());
        np.keywords = kw.value.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const [en, tr, ku] = l.split("|").map((x) => (x || "").trim()); return { en, tr: tr || en, ku: ku || en }; });
        data.profile = np; data.metrics = { ...(data.metrics || {}), hIndex: hi.value.trim(), hIndexSource: hs.value.trim(), asOf: ao.value, chartSource: cs.value.trim() };
        data.skills = sk.value.split("\n").map((x) => x.trim()).filter(Boolean);
        await saveContent("Update profile");
      }, "Profile saved. The live site updates in about a minute.");
      save.disabled = false; if (ok) render();
    });
  }

  // ------------------------------------------------------------------ start
  (async function start() {
    if (cfg.token && cfg.owner && cfg.repo) {
      $main().append(h("div", { class: "msg info" }, icon("fa-solid fa-spinner spin"), " Loading your content…"));
      try { await loadContent(); } catch (e) { data = null; current = "settings"; render(); flash($main(), "err", "Could not load: " + e.message); return; }
    }
    render();
  })();
})();

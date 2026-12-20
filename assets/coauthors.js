/* Co-authors page: a network of everyone Elham has published with, built from the publication
   list (so new co-authors appear automatically), enriched with the details in data.coauthors
   (photo, university, country, links, email) and, where those are missing, with affiliations
   from OpenAlex. */
(function () {
  "use strict";
  const SELF = ["elham tahsin yasin", "elham yasin", "elham t yasin", "e t yasin", "yasin elham"];
  const PALETTE = ["#467e5d", "#b5555a", "#2b6c9e", "#9a6a19", "#6b4a9e", "#22706f", "#a4532f", "#5f7a2f", "#9e3f78", "#3e5f8a", "#8a6d3b", "#3d8058"];
  const norm = (s) => String(s || "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/İ/g, "I").toLowerCase().replace(/[.\-'’]/g, " ").replace(/\s+/g, " ").trim();
  const flag = (cc) => (/^[A-Za-z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : "");
  let graph = null, oa = {}, sim = null, selected = null, focusCC = null;
  const pos = {};

  function countryName(cc, lang) {
    if (!cc) return "";
    try { return new Intl.DisplayNames([lang === "ku" ? "ckb" : lang, "en"], { type: "region" }).of(cc.toUpperCase()); } catch (e) { return cc.toUpperCase(); }
  }

  function build(S) {
    const data = S.data, manual = data.coauthors || [], alias = {};
    manual.forEach((m, i) => [m.name, ...String(m.aliases || "").split(/[;\n]/)].map(norm).filter(Boolean).forEach((k) => (alias[k] = i)));
    const people = {}, edges = {};
    const keyOf = (name) => { const n = norm(name); return alias[n] != null ? "m" + alias[n] : "n:" + n; };
    (data.publications || []).filter((p) => p.status !== "review").forEach((p) => {
      const names = window.PaperPage ? window.PaperPage.authorsOf(p) : String(p.authors || "").split(/\s*,\s*/);
      const keys = [];
      names.forEach((nm) => {
        if (SELF.includes(norm(nm))) return;
        const k = keyOf(nm);
        if (keys.includes(k)) return;
        keys.push(k);
        const person = people[k] || (people[k] = { key: k, name: nm, papers: [], years: [] });
        if (alias[norm(nm)] != null) person.name = manual[alias[norm(nm)]].name;
        person.papers.push(p); person.years.push(+p.year || 0);
      });
      keys.forEach((a, i) => keys.slice(i + 1).forEach((b) => { const id = a < b ? a + "|" + b : b + "|" + a; edges[id] = (edges[id] || 0) + 1; }));
    });
    const nodes = Object.values(people).map((p) => {
      const m = p.key[0] === "m" ? manual[+p.key.slice(1)] : null;
      return { ...p, n: p.papers.length, last: Math.max(...p.years), m };
    });
    // manual entries without a shared publication yet (e.g. a paper still under review) are still shown
    manual.forEach((m, i) => { if (!people["m" + i] && m.name) nodes.push({ key: "m" + i, name: m.name, papers: [], years: [], n: 0, last: 0, m }); });
    const links = nodes.map((n) => ({ source: "self", target: n.key, w: Math.max(1, n.n), self: true }))
      .concat(Object.entries(edges).map(([id, w]) => { const [a, b] = id.split("|"); return { source: a, target: b, w }; }));
    return { nodes, links };
  }

  // details for one person: manual data first, then OpenAlex
  function info(n) {
    const m = n.m || {}, o = oa[norm(n.name)] || {};
    return { photo: m.photo || "", aff: m.affiliation || o.aff || "", cc: (m.countryCode || o.cc || "").toUpperCase(), link: m.link || o.link || "", email: m.email || "", from: m.affiliation ? "" : (o.aff ? "OpenAlex" : "") };
  }

  function colors(S) {
    const ccs = {};
    graph.nodes.forEach((n) => { const c = info(n).cc || "?"; ccs[c] = (ccs[c] || 0) + 1; });
    const order = Object.keys(ccs).filter((c) => c !== "?").sort((a, b) => ccs[b] - ccs[a]);
    const map = {}; order.forEach((c, i) => (map[c] = PALETTE[i % PALETTE.length])); map["?"] = "#77736b";
    return { map, ccs, order };
  }

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="coauthors"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    if (!graph) graph = build(S);
    const col = colors(S);
    const insts = new Set(graph.nodes.map((n) => info(n).aff).filter(Boolean));
    box.innerHTML = `
      <div class="co-stats"><div class="stat"><b>${esc(k(graph.nodes.length))}</b><span>${esc(t("co.people"))}</span></div>
        <div class="stat"><b>${esc(k(col.order.length))}</b><span>${esc(t("co.countries"))}</span></div>
        <div class="stat"><b>${esc(k(insts.size))}</b><span>${esc(t("co.institutions"))}</span></div></div>
      <div class="co-wrap">
        <div class="co-net" role="group" aria-label="${esc(t("co.netLabel"))}"><svg aria-label="${esc(t("co.netLabel"))}"></svg>
          <div class="co-tools"><button class="btn sm" data-zoom="1" aria-label="Zoom in"><i class="fa-solid fa-plus"></i></button><button class="btn sm" data-zoom="-1" aria-label="Zoom out"><i class="fa-solid fa-minus"></i></button><button class="btn sm" data-zoom="0" aria-label="Reset"><i class="fa-solid fa-expand"></i></button></div>
          <p class="co-hint muted small">${esc(t("co.hint"))}</p></div>
        <div class="co-side">
          <div class="co-card" data-bind="coCard">${cardHtml(null, S)}</div>
          <h2 class="co-h">${esc(t("co.byCountry"))}</h2>
          <ul class="co-legend">${col.order.concat(col.ccs["?"] ? ["?"] : []).map((c) => `<li><button data-cc="${c}" class="${focusCC === c ? "on" : ""}"><i style="background:${col.map[c]}"></i>${c === "?" ? esc(t("co.unknown")) : `${flag(c)} ${esc(countryName(c, S.lang))}`}<span>${esc(k(col.ccs[c]))}</span></button></li>`).join("")}</ul>
        </div>
      </div>
      <h2 class="mt">${esc(t("co.all"))}</h2>
      <label class="search co-search"><i class="fa-solid fa-magnifying-glass"></i><input type="search" data-co-q placeholder="${esc(t("co.search"))}"></label>
      <div class="co-grid">${[...graph.nodes].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).map((n) => personCard(n, S, col)).join("")}</div>`;
    draw(S, col);
  }

  const initials = (name) => String(name).split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  function personCard(n, S, col) {
    const i = info(n), esc = S.esc, t = S.t;
    return `<button class="co-person" data-person="${esc(n.key)}" data-name="${esc(norm(n.name + " " + i.aff))}">
      <span class="av" style="--c:${col.map[i.cc || "?"]}">${i.photo && S.safeUrl(i.photo) ? `<img src="${esc(i.photo)}" alt="" loading="lazy">` : esc(initials(n.name))}</span>
      <span class="pi"><b>${esc(n.name)}</b><span class="small">${esc(i.aff || "")}</span><span class="small muted">${i.cc ? flag(i.cc) + " " + esc(countryName(i.cc, S.lang)) + " · " : ""}${esc(S.kuNum(n.n))} ${esc(t(n.n === 1 ? "co.paper" : "co.papers"))}</span></span></button>`;
  }

  function cardHtml(n, S) {
    const t = S.t, esc = S.esc;
    if (!n) return `<p class="muted">${esc(t("co.pick"))}</p>`;
    if (n.key === "self") return `<div class="cc-head"><span class="av big"><img src="img/photo.jpg" alt=""></span><div><b>${esc(S.data.profile.name)}</b><span class="small">${esc(S.tr(S.data.profile.university))}</span></div></div>`;
    const i = info(n);
    const pubs = [...n.papers].sort((a, b) => b.year - a.year);
    return `<div class="cc-head"><span class="av big" style="--c:#467e5d">${i.photo && S.safeUrl(i.photo) ? `<img src="${esc(i.photo)}" alt="">` : esc(initials(n.name))}</span>
      <div><b>${esc(n.name)}</b>${i.aff ? `<span class="small">${esc(i.aff)}</span>` : ""}${i.cc ? `<span class="small">${flag(i.cc)} ${esc(countryName(i.cc, S.lang))}</span>` : ""}
      ${i.from ? `<span class="tiny muted">${esc(t("co.from"))} ${i.from}</span>` : ""}</div></div>
      <div class="cc-links">${i.link && S.safeUrl(i.link) ? `<a class="btn sm" href="${esc(i.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-id-card"></i>${esc(t("co.profile"))}</a>` : ""}
        ${i.email ? `<a class="btn sm" href="mailto:${esc(i.email)}"><i class="fa-solid fa-envelope"></i>${esc(i.email)}</a>` : ""}</div>
      <p class="small"><b>${esc(S.kuNum(n.n))}</b> ${esc(t("co.together"))}:</p>
      <ol class="cc-pubs">${pubs.map((p) => `<li><a href="${esc(window.PaperPage ? window.PaperPage.fileName(p) : "publications.html")}">${esc(p.title)}</a> <span class="muted">(${esc(S.kuNum(p.year))})</span></li>`).join("")}</ol>`;
  }

  function select(key, S) {
    selected = key;
    const n = key === "self" ? { key: "self" } : graph.nodes.find((x) => x.key === key);
    const el = document.querySelector('[data-bind="coCard"]');
    if (el) el.innerHTML = cardHtml(n, S);
    highlight();
    if (window.innerWidth < 900 && el) el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
  function highlight() {
    const svg = window.d3 && d3.select(".co-net svg");
    if (!svg || svg.empty()) return;
    const S = window.SITE, col = colors(S);
    const near = new Set();
    if (selected) { near.add(selected); graph.links.forEach((l) => { const a = l.source.key || l.source, b = l.target.key || l.target; if (a === selected) near.add(b); if (b === selected) near.add(a); }); }
    svg.selectAll("g.node").classed("dim", (d) => (selected && !near.has(d.key)) || (focusCC && d.key !== "self" && (info(d).cc || "?") !== focusCC)).classed("sel", (d) => d.key === selected);
    svg.selectAll("line.link").classed("dim", (l) => (selected && l.source.key !== selected && l.target.key !== selected) || (focusCC && !(((info(l.source).cc || "?") === focusCC || l.source.key === "self") && ((info(l.target).cc || "?") === focusCC || l.target.key === "self"))))
      .classed("hot", (l) => selected && (l.source.key === selected || l.target.key === selected));
    void col;
  }

  let zoomer = null, svgSel = null;
  function draw(S, col) {
    if (!window.d3) return;
    const wrap = document.querySelector(".co-net"), svg = d3.select(".co-net svg");
    const W = wrap.clientWidth, H = Math.max(420, Math.min(640, Math.round(W * 0.72)));
    svg.attr("viewBox", `0 0 ${W} ${H}`).attr("height", H);
    const self = { key: "self", name: S.data.profile.name, n: 0, fx: W / 2, fy: H / 2 };
    const nodes = [self, ...graph.nodes.map((n) => ({ ...n }))];
    const had = Object.keys(pos).length > 0;
    nodes.forEach((n) => { const p = pos[n.key]; if (p && n.key !== "self") { n.x = p.x * W; n.y = p.y * H; } });
    const byKey = Object.fromEntries(nodes.map((n) => [n.key, n]));
    const links = graph.links.map((l) => ({ ...l, source: byKey[l.source.key || l.source], target: byKey[l.target.key || l.target] })).filter((l) => l.source && l.target);
    graph.links = links;
    const r = (d) => (d.key === "self" ? 34 : 9 + Math.sqrt(d.n || 1) * 5);
    const g = svg.append("g");
    zoomer = d3.zoom().scaleExtent([0.4, 4]).on("zoom", (e) => g.attr("transform", e.transform));
    svg.call(zoomer).on("dblclick.zoom", null);
    svgSel = svg;
    const defs = svg.append("defs");
    const link = g.append("g").selectAll("line").data(links).join("line").attr("class", (d) => "link" + (d.self ? " to-self" : ""))
      .attr("stroke", (d) => (d.self ? col.map[info(d.target).cc || "?"] : "#b9b2a6")).attr("stroke-width", (d) => Math.min(9, 0.8 + d.w * (d.self ? 0.55 : 0.9)));
    const node = g.append("g").selectAll("g").data(nodes).join("g").attr("class", "node").attr("tabindex", 0).attr("role", "button")
      .attr("aria-label", (d) => d.name)
      .on("click", (e, d) => { e.stopPropagation(); select(d.key, S); })
      .on("keydown", (e, d) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); select(d.key, S); } })
      .call(d3.drag().on("start", (e, d) => { if (!e.active) sim.alphaTarget(0.2).restart(); d.fx = d.x; d.fy = d.y; })
        .on("drag", (e, d) => { d.fx = e.x; d.fy = e.y; })
        .on("end", (e, d) => { if (!e.active) sim.alphaTarget(0); if (d.key !== "self") { d.fx = null; d.fy = null; } }));
    node.each(function (d, i) {
      const el = d3.select(this), i2 = info(d), rad = r(d), photo = d.key === "self" ? "img/photo.jpg" : (i2.photo && S.safeUrl(i2.photo) ? i2.photo : "");
      const color = d.key === "self" ? "#b5555a" : col.map[i2.cc || "?"];
      el.append("circle").attr("r", rad + 3).attr("fill", "#fff").attr("stroke", color).attr("stroke-width", d.key === "self" ? 4 : 3);
      if (photo) {
        const id = "clip" + i;
        defs.append("clipPath").attr("id", id).append("circle").attr("r", rad);
        el.append("image").attr("href", photo).attr("x", -rad).attr("y", -rad).attr("width", rad * 2).attr("height", rad * 2).attr("clip-path", `url(#${id})`).attr("preserveAspectRatio", "xMidYMid slice");
      } else {
        el.append("circle").attr("r", rad).attr("fill", color);
        el.append("text").attr("class", "ini").attr("dy", "0.35em").attr("text-anchor", "middle").style("font-size", Math.max(8, rad * 0.7) + "px").text(initials(d.name));
      }
      el.append("text").attr("class", "lab").attr("text-anchor", "middle").attr("y", rad + 15).text(d.key === "self" ? "" : (d.n >= 2 || graph.nodes.length < 25 ? d.name.split(/\s+/).slice(-1)[0] : ""));
      el.append("title").text(d.name + (d.n ? ` — ${d.n}` : ""));
    });
    svg.on("click", () => { selected = null; const el = document.querySelector('[data-bind="coCard"]'); if (el) el.innerHTML = cardHtml(null, S); highlight(); });
    if (sim) sim.stop();
    sim = d3.forceSimulation(nodes)
      .force("link", d3.forceLink(links).id((d) => d.key).distance((l) => (l.self ? 150 - Math.min(70, l.w * 9) : 60)).strength((l) => (l.self ? 0.5 : 0.08)))
      .force("charge", d3.forceManyBody().strength(-170))
      .force("collide", d3.forceCollide().radius((d) => r(d) + 10))
      .force("x", d3.forceX(W / 2).strength(0.04)).force("y", d3.forceY(H / 2).strength(0.06))
      .on("tick", () => {
        link.attr("x1", (d) => d.source.x).attr("y1", (d) => d.source.y).attr("x2", (d) => d.target.x).attr("y2", (d) => d.target.y);
        node.attr("transform", (d) => `translate(${d.x},${d.y})`);
        nodes.forEach((d) => (pos[d.key] = { x: d.x / W, y: d.y / H }));
      });
    if (had) sim.alpha(0.25);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { sim.stop(); for (let i = 0; i < 300; i++) sim.tick(); sim.on("tick")(); }
    highlight();
  }

  // OpenAlex: affiliations of co-authors, for people without details on the site
  function enrich() {
    fetch("https://api.openalex.org/works?filter=author.id:A5023379741&select=publication_year,authorships&per_page=200&mailto=iyasin@sinop.edu.tr")
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => {
        (j.results || []).sort((a, b) => (a.publication_year || 0) - (b.publication_year || 0)).forEach((w) => (w.authorships || []).forEach((a) => {
          const names = [a.author && a.author.display_name, a.raw_author_name].filter(Boolean).map(norm);
          const inst = (a.institutions || [])[0];
          const rec = { aff: inst ? inst.display_name : "", cc: inst ? inst.country_code || "" : "", link: a.author && a.author.id ? a.author.id : "" };
          names.forEach((n) => { if (!SELF.includes(n)) oa[n] = { ...oa[n], ...Object.fromEntries(Object.entries(rec).filter(([, v]) => v)) }; });
        }));
        render();
      }).catch(() => {});
  }

  document.addEventListener("click", (e) => {
    const S = window.SITE;
    const p = e.target.closest("[data-person]");
    if (p) { select(p.dataset.person, S); document.querySelector(".co-net").scrollIntoView({ behavior: "smooth", block: "center" }); return; }
    const c = e.target.closest("[data-cc]");
    if (c) { focusCC = focusCC === c.dataset.cc ? null : c.dataset.cc; document.querySelectorAll("[data-cc]").forEach((b) => b.classList.toggle("on", b.dataset.cc === focusCC)); highlight(); return; }
    const z = e.target.closest("[data-zoom]");
    if (z && zoomer && svgSel) { const v = +z.dataset.zoom; if (v) svgSel.transition().duration(250).call(zoomer.scaleBy, v > 0 ? 1.3 : 1 / 1.3); else svgSel.transition().duration(300).call(zoomer.transform, d3.zoomIdentity); }
  });
  document.addEventListener("input", (e) => {
    if (!e.target.matches("[data-co-q]")) return;
    const q = norm(e.target.value);
    document.querySelectorAll(".co-person").forEach((el) => { el.hidden = q && !el.dataset.name.includes(q); });
  });
  let rz = 0;
  window.addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { if (graph) render(); }, 250); });
  let started = false;
  document.addEventListener("site:render", () => { render(); if (!started) { started = true; enrich(); } });
})();

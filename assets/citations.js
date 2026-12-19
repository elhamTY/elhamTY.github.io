/* Citation analysis page. Reads live data from OpenAlex (free, open scholarly database) in the
   visitor's browser and separates self-citations (citing papers that Elham co-authored) from
   citations by others. Nothing is stored; the numbers update whenever OpenAlex updates. */
(function () {
  "use strict";
  const AUTHOR = "A5023379741";
  const API = "https://api.openalex.org";
  const MAIL = "mailto=iyasin@sinop.edu.tr";
  let model = null, failed = false, loading = true;
  const sort = { key: "cites", dir: -1 };
  const open = new Map(); // workId -> {state, list}
  const short = (id) => String(id || "").replace("https://openalex.org/", "");

  function getJSON(url) {
    return fetch(url + (url.includes("?") ? "&" : "?") + MAIL).then((r) => (r.ok ? r.json() : Promise.reject(new Error(r.status))));
  }

  function build(author, works) {
    const mine = new Set(works.map((w) => short(w.id)));
    const self = {}, selfByYear = {};
    works.forEach((w) => (w.referenced_works || []).forEach((ref) => {
      const r = short(ref);
      if (!mine.has(r)) return;
      self[r] = (self[r] || 0) + 1;
      if (w.publication_year) selfByYear[w.publication_year] = (selfByYear[w.publication_year] || 0) + 1;
    }));
    const rows = works.map((w) => {
      const id = short(w.id), total = w.cited_by_count || 0, s = Math.min(self[id] || 0, total);
      const loc = w.primary_location && w.primary_location.source;
      return { id, title: w.display_name || w.title || "", year: w.publication_year || "", venue: (loc && loc.display_name) || "", doi: (w.doi || "").replace(/^https?:\/\/doi\.org\//, ""),
        total, self: s, others: total - s, authors: (w.authorships || []).map((a) => a.author && short(a.author.id)).filter(Boolean) };
    });
    const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
    const hIdx = (k) => { const v = rows.map((r) => r[k]).sort((a, b) => b - a); let h = 0; while (h < v.length && v[h] >= h + 1) h++; return h; };
    const years = {};
    (author.counts_by_year || []).forEach((c) => { years[c.year] = { total: c.cited_by_count || 0 }; });
    Object.keys(years).forEach((y) => { const s = Math.min(selfByYear[y] || 0, years[y].total); years[y].self = s; years[y].others = years[y].total - s; });
    return { rows, total: sum("total"), self: sum("self"), others: sum("others"), h: hIdx("total"), hOthers: hIdx("others"),
      cited: rows.filter((r) => r.total > 0).length, years, when: new Date() };
  }

  function load() {
    Promise.all([
      getJSON(`${API}/authors/${AUTHOR}?select=counts_by_year,cited_by_count`),
      getJSON(`${API}/works?filter=author.id:${AUTHOR}&select=id,doi,display_name,publication_year,cited_by_count,referenced_works,primary_location,authorships&per_page=200`),
    ]).then(([a, w]) => { model = build(a, w.results || []); loading = false; render(); })
      .catch(() => { failed = true; loading = false; render(); });
  }

  // ------------------------------------------------------------------ rendering
  function stacked(years, S) {
    const ys = Object.keys(years).map(Number).filter((y) => years[y].total > 0 || y >= 2020).sort((a, b) => a - b);
    if (!ys.length) return "";
    const W = 560, H = 250, top = 26, bottom = 30, pad = 8, ih = H - top - bottom;
    const max = Math.max(1, ...ys.map((y) => years[y].total));
    const slot = (W - 2 * pad) / ys.length, bw = Math.min(48, slot * 0.62);
    const bars = ys.map((y, i) => {
      const d = years[y], x = pad + i * slot + (slot - bw) / 2;
      const ho = Math.round((d.others / max) * ih), hs = Math.round((d.self / max) * ih);
      const yo = top + ih - ho, ys2 = yo - hs;
      return `<g><title>${y}: ${S.kuNum(d.others)} ${S.esc(S.t("cit.others"))} + ${S.kuNum(d.self)} ${S.esc(S.t("cit.self"))}</title>` +
        `<rect class="bar b1" x="${x.toFixed(1)}" y="${yo}" width="${bw.toFixed(1)}" height="${ho}" rx="3"/>` +
        (hs ? `<rect class="bar b2" x="${x.toFixed(1)}" y="${ys2}" width="${bw.toFixed(1)}" height="${hs}" rx="3"/>` : "") +
        `<text class="val" x="${(x + bw / 2).toFixed(1)}" y="${ys2 - 6}" text-anchor="middle">${S.esc(S.kuNum(d.total))}</text>` +
        `<text class="lab" x="${(x + bw / 2).toFixed(1)}" y="${H - 9}" text-anchor="middle">${S.esc(S.kuNum(y))}</text></g>`;
    }).join("");
    return `<svg viewBox="0 0 ${W} ${H}" role="img" direction="ltr"><line class="axis" x1="${pad}" x2="${W - pad}" y1="${top + ih}" y2="${top + ih}"/>${bars}</svg>
      <div class="legend"><span><i class="sw1"></i>${S.esc(S.t("cit.others"))}</span><span><i class="sw2"></i>${S.esc(S.t("cit.self"))}</span></div>`;
  }

  function citingList(row, st, S) {
    if (st.state === "loading") return `<div class="muted small cit-sub"><i class="fa-solid fa-spinner fa-spin"></i> ${S.esc(S.t("cit.loading"))}</div>`;
    if (st.state === "error") return `<div class="muted small cit-sub">${S.esc(S.t("cit.error"))}</div>`;
    const co = new Set(row.authors.filter((a) => a !== AUTHOR));
    const items = st.list.map((w) => {
      const au = (w.authorships || []).map((a) => a.author && short(a.author.id));
      const kind = au.includes(AUTHOR) ? "self" : au.some((a) => co.has(a)) ? "co" : "ind";
      const src = w.primary_location && w.primary_location.source && w.primary_location.source.display_name;
      const doi = (w.doi || "").replace(/^https?:\/\/doi\.org\//, "");
      const names = (w.authorships || []).slice(0, 4).map((a) => a.author && a.author.display_name).filter(Boolean).join(", ") + ((w.authorships || []).length > 4 ? " et al." : "");
      return { kind, html: `<li class="k-${kind}"><span class="badge ${kind === "self" ? "rev" : kind === "co" ? "co" : "oa"}">${S.esc(S.t("cit.kind." + kind))}</span>
        <div><div class="ct">${doi ? `<a href="https://doi.org/${S.esc(doi)}" target="_blank" rel="noopener">${S.esc(w.display_name)}</a>` : S.esc(w.display_name)}</div>
        <div class="muted small">${S.esc(names)}${src ? " · <em>" + S.esc(src) + "</em>" : ""}${w.publication_year ? " · " + S.esc(S.kuNum(w.publication_year)) : ""}</div></div></li>` };
    });
    const n = (k) => items.filter((i) => i.kind === k).length;
    return `<div class="cit-sub"><p class="small"><b>${S.kuNum(items.length)}</b> ${S.esc(S.t("cit.citingPapers"))}: ${S.kuNum(n("ind"))} ${S.esc(S.t("cit.kind.ind"))} · ${S.kuNum(n("co"))} ${S.esc(S.t("cit.kind.co"))} · ${S.kuNum(n("self"))} ${S.esc(S.t("cit.kind.self"))}</p>
      <ol class="citing">${items.map((i) => i.html).join("")}</ol></div>`;
  }

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="citations"]');
    if (!S || !box) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    if (loading) { box.innerHTML = `<div class="empty"><i class="fa-solid fa-spinner fa-spin"></i> ${esc(t("cit.loading"))}</div>`; return; }
    if (failed || !model) { box.innerHTML = `<div class="empty">${esc(t("cit.error"))} <a href="https://openalex.org/authors/${AUTHOR}" target="_blank" rel="noopener">OpenAlex →</a></div>`; return; }
    const m = model, pct = m.total ? Math.round((m.self / m.total) * 1000) / 10 : 0;
    const cards = [[m.total, t("cit.total"), ""], [m.others, t("cit.others"), "good"], [m.self, t("cit.self"), "warn"], [pct + "%", t("cit.selfRate"), ""],
      [m.h, t("cit.h"), ""], [m.hOthers, t("cit.hOthers"), "good"]];
    const rows = [...m.rows].sort((a, b) => {
      const ka = a[sort.key], kb = b[sort.key];
      return (typeof ka === "string" ? String(ka).localeCompare(String(kb)) : (ka - kb)) * sort.dir || (b.total - a.total);
    });
    const H = [["title", t("cit.col.paper")], ["year", t("cit.col.year")], ["total", t("cit.col.total")], ["others", t("cit.others")], ["self", t("cit.self")]];
    const th = H.map(([key, l]) => `<th><button class="sort${sort.key === key ? " on" : ""}" data-sort="${key}">${esc(l)}${sort.key === key ? (sort.dir < 0 ? " ↓" : " ↑") : ""}</button></th>`).join("");
    const body = rows.map((r) => {
      const st = open.get(r.id);
      const cells = [`<div class="pt">${r.doi ? `<a href="https://doi.org/${esc(r.doi)}" target="_blank" rel="noopener">${esc(r.title)}</a>` : esc(r.title)}</div>${r.venue ? `<div class="muted small"><em>${esc(r.venue)}</em></div>` : ""}
          ${r.total ? `<button class="btn sm cit-toggle" data-work="${esc(r.id)}"><i class="fa-solid ${st ? "fa-chevron-up" : "fa-list"}"></i>${esc(t(st ? "cit.hide" : "cit.show"))}</button>` : ""}`,
        esc(k(r.year)), `<b>${esc(k(r.total))}</b>`, `<span class="num good">${esc(k(r.others))}</span>`, `<span class="num warn">${esc(k(r.self))}</span>`];
      return `<tr>${cells.map((c, i) => `<td data-label="${esc(H[i][1])}"><div>${c}</div></td>`).join("")}</tr>` + (st ? `<tr class="cit-subrow"><td colspan="5">${citingList(r, st, S)}</td></tr>` : "");
    }).join("");
    const cm = (S.data && S.data.citationMetrics) || [];
    const other = cm.filter((r) => !/openalex/i.test(r.db) && r.cites);
    box.innerHTML = `
      <div class="cit-cards">${cards.map(([v, l, c]) => `<div class="stat ${c}"><b>${esc(k(v))}</b><span>${esc(l)}</span></div>`).join("")}</div>
      <p class="muted small">${esc(t("cit.def"))} ${esc(t("cit.source"))} ${esc(S.fmtDate(m.when.toISOString().slice(0, 10)))} · ${esc(k(m.rows.length))} ${esc(t("cit.works"))}, ${esc(k(m.cited))} ${esc(t("cit.citedWorks"))}.</p>
      <div class="charts"><figure class="chart"><figcaption>${esc(t("cit.byYear"))}</figcaption>${stacked(m.years, S)}</figure>
        <figure class="chart donut-box"><figcaption>${esc(t("cit.share"))}</figcaption>${donut(m, S)}</figure></div>
      ${other.length ? `<details class="metrics-box"><summary><i class="fa-solid fa-scale-balanced"></i> ${esc(t("cit.otherDb"))}</summary><div class="table-wrap"><table class="courses mtable"><thead><tr><th>${esc(t("metricsCols")[0])}</th><th>${esc(t("cit.col.total"))}</th><th>${esc(t("cit.self"))}</th><th>${esc(t("cit.others"))}</th></tr></thead><tbody>
        ${other.map((r) => { const s = r.self === "" || r.self == null ? null : Number(r.self); return `<tr><td data-label="${esc(t("metricsCols")[0])}"><div><b>${esc(r.db)}</b></div></td><td data-label="${esc(t("cit.col.total"))}"><div>${esc(k(r.cites))}</div></td><td data-label="${esc(t("cit.self"))}"><div>${s == null ? "—" : esc(k(s))}</div></td><td data-label="${esc(t("cit.others"))}"><div>${s == null ? "—" : esc(k(Number(r.cites) - s))}</div></td></tr>`; }).join("")}
        </tbody></table></div><p class="muted small">${esc(t("cit.otherDbNote"))}</p></details>` : ""}
      <h2 class="mt">${esc(t("cit.perPaper"))}</h2>
      <div class="table-wrap"><table class="courses cit-table"><thead><tr>${th}</tr></thead><tbody>${body}</tbody></table></div>`;
  }

  function donut(m, S) {
    if (!m.total) return "";
    const R = 70, C = 2 * Math.PI * R, f = m.self / m.total;
    return `<svg viewBox="0 0 200 200" class="donut" role="img" direction="ltr"><circle cx="100" cy="100" r="${R}" class="d-o"/>
      <circle cx="100" cy="100" r="${R}" class="d-s" stroke-dasharray="${(f * C).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 100 100)"/>
      <text x="100" y="110" text-anchor="middle" class="d-big">${S.esc(S.kuNum(Math.round((1 - f) * 1000) / 10))}%</text></svg>
      <p class="muted small" style="text-align:center;margin:4px 0 0">${S.esc(S.t("cit.others"))}</p>
      <div class="legend"><span><i class="sw1"></i>${S.esc(S.t("cit.others"))}: ${S.esc(S.kuNum(m.others))}</span><span><i class="sw2"></i>${S.esc(S.t("cit.self"))}: ${S.esc(S.kuNum(m.self))}</span></div>`;
  }

  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-sort]");
    if (s) { const key = s.dataset.sort; sort.dir = sort.key === key ? -sort.dir : (key === "title" ? 1 : -1); sort.key = key; render(); return; }
    const tg = e.target.closest(".cit-toggle");
    if (!tg) return;
    const id = tg.dataset.work;
    if (open.has(id)) { open.delete(id); render(); return; }
    const st = { state: "loading", list: [] }; open.set(id, st); render();
    getJSON(`${API}/works?filter=cites:${id}&select=id,doi,display_name,publication_year,authorships,primary_location&per_page=200&sort=publication_year:desc`)
      .then((j) => { st.state = "ok"; st.list = j.results || []; render(); })
      .catch(() => { st.state = "error"; render(); });
  });
  document.addEventListener("site:render", render);
  load();
})();

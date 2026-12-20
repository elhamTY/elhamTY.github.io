// Weekly OpenAlex update (run by .github/workflows/openalex.yml).
// Writes data/openalex.json: citation totals, citations per year, citations per paper (by DOI)
// and the works OpenAlex knows that are not yet on the website. data/content.json is never changed.
import fs from "node:fs";

const AUTHOR = "A5023379741";
const MAILTO = "iyasin@sinop.edu.tr"; // OpenAlex "polite pool"
const OUT = "data/openalex.json";
const api = (path) => `https://api.openalex.org/${path}${path.includes("?") ? "&" : "?"}mailto=${encodeURIComponent(MAILTO)}`;

async function get(url, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { "User-Agent": "elhamty.github.io site-bot" } });
      if (!r.ok) throw new Error(r.status + " " + r.statusText);
      return await r.json();
    } catch (e) {
      if (i >= tries) throw e;
      await new Promise((res) => setTimeout(res, 3000 * i));
    }
  }
}
const normDoi = (d) => String(d || "").toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//, "").trim();
const normTitle = (t) => String(t || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "").slice(0, 70);

const site = JSON.parse(fs.readFileSync("data/content.json", "utf8"));
const pubs = site.publications || [];
const siteDois = new Set(pubs.map((p) => normDoi(p.doi)).filter(Boolean));
const siteTitles = new Map(pubs.map((p) => [normTitle(p.title), p]));

const author = await get(api(`authors/${AUTHOR}`));
let works = [], cursor = "*";
while (cursor) {
  const page = await get(api(`works?filter=author.id:${AUTHOR}&per-page=200&cursor=${encodeURIComponent(cursor)}&select=id,doi,display_name,publication_year,cited_by_count,type,authorships,primary_location`));
  works = works.concat(page.results || []);
  cursor = page.meta && page.meta.next_cursor && (page.results || []).length ? page.meta.next_cursor : null;
}

const perDoi = {};
for (const w of works) {
  const d = normDoi(w.doi);
  if (d) perDoi[d] = Math.max(perDoi[d] || 0, w.cited_by_count || 0);
}

const SKIP = new Set(["dataset", "paratext", "peer-review", "erratum", "retraction", "supplementary-materials", "other"]);
const seen = new Set(), notOnSite = [];
for (const w of works.sort((a, b) => (b.publication_year || 0) - (a.publication_year || 0))) {
  if (SKIP.has(w.type)) continue;
  const d = normDoi(w.doi), nt = normTitle(w.display_name);
  if (!nt || seen.has(nt)) continue;
  seen.add(nt);
  const match = siteTitles.get(nt);
  if ((d && siteDois.has(d)) || (match && match.status !== "review")) continue;
  notOnSite.push({
    title: String(w.display_name || "").replace(/<[^>]+>/g, ""),
    year: w.publication_year || "",
    doi: d,
    type: w.type || "",
    venue: (w.primary_location && w.primary_location.source && w.primary_location.source.display_name) || "",
    authors: (w.authorships || []).map((a) => a.author && a.author.display_name).filter(Boolean).join(", "),
    cites: w.cited_by_count || 0,
    ...(match ? { reviewId: match.id } : {}),
  });
}

const s = author.summary_stats || {};
const out = {
  updated: new Date().toISOString().slice(0, 10),
  author: { works: author.works_count || works.length, cites: author.cited_by_count || 0, h: s.h_index ?? "", i10: s.i10_index ?? "" },
  byYear: (author.counts_by_year || []).map((r) => ({ year: r.year, cites: r.cited_by_count || 0 })).filter((r) => r.year >= 2019).sort((a, b) => a.year - b.year),
  works: Object.fromEntries(Object.entries(perDoi).sort()),
  notOnSite,
};

// Only write when something other than the date changed, so the repository is not touched every week for nothing.
let old = null;
try { old = JSON.parse(fs.readFileSync(OUT, "utf8")); } catch (e) {}
const strip = (o) => JSON.stringify({ ...o, updated: "" });
if (old && strip(old) === strip(out)) { console.log("No change since", old.updated); process.exit(0); }
fs.writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
console.log(`Saved: ${out.author.cites} citations, h ${out.author.h}, ${Object.keys(out.works).length} DOIs, ${notOnSite.length} works not on the site`);

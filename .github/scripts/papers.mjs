// Rebuilds paper/<id>.html (one page per publication, read by Google Scholar) and sitemap.xml from
// data/content.json. Run by .github/workflows/build.yml after every content change, and usable locally.
// Files are only rewritten when their content really changes.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ROOT = process.cwd();
const PP = require(path.join(ROOT, "assets/paperpage.js"));
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data/content.json"), "utf8"));
// Same cache-busting version the admin page uses, so both produce identical pages.
const version = (fs.readFileSync(path.join(ROOT, "assets/admin.js"), "utf8").match(/const PAGE_V = "([^"]+)"/) || [])[1] || "1";
const opts = { version, goatcounter: (data.profile && data.profile.goatcounter) || "" };

const write = (file, text) => {
  const p = path.join(ROOT, file);
  if (fs.existsSync(p) && fs.readFileSync(p, "utf8") === text) return false;
  fs.writeFileSync(p, text); return true;
};
fs.mkdirSync(path.join(ROOT, "paper"), { recursive: true });
const keep = new Set();
let changed = 0;
for (const p of data.publications || []) {
  if (!PP.hasPage(p)) continue;
  const f = PP.fileName(p); keep.add(path.basename(f));
  if (write(f, PP.page(p, opts))) changed++;
}
for (const f of fs.readdirSync(path.join(ROOT, "paper"))) if (!keep.has(f)) { fs.unlinkSync(path.join(ROOT, "paper", f)); changed++; }

const today = new Date().toISOString().slice(0, 10);
const urls = PP.STATIC_PAGES.filter((u) => !u.endsWith(".html") || fs.existsSync(path.join(ROOT, u))).concat((data.publications || []).filter(PP.hasPage).map(PP.fileName));
const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => `  <url><loc>https://elhamty.github.io/${u}</loc><lastmod>${today}</lastmod></url>\n`).join("") + "</urlset>\n";
const strip = (x) => x.replace(/<lastmod>[^<]*<\/lastmod>/g, "");
const old = fs.existsSync(path.join(ROOT, "sitemap.xml")) ? fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8") : "";
if (strip(old) !== strip(xml)) { fs.writeFileSync(path.join(ROOT, "sitemap.xml"), xml); changed++; }
console.log(`${keep.size} paper pages, ${urls.length} sitemap URLs, ${changed} file(s) changed (version ${version})`);

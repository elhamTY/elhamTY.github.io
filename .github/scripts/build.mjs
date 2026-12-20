// Builds files that need a real browser (run by .github/workflows/build.yml, or locally):
//   files/cv/Elham-Tahsin-Yasin-CV-EN|TR|KU.pdf  – the CV page printed to PDF
//   img/og/<page>.jpg and img/og/paper/<id>.jpg  – link preview cards (LinkedIn, WhatsApp, X…)
// Usage: node build.mjs <site-url> [cv] [og]   (the site folder must be served at <site-url>)
import fs from "node:fs";
import crypto from "node:crypto";
import vm from "node:vm";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
import { chromium } from "playwright-core";

const BASE = (process.argv[2] || "http://localhost:8000").replace(/\/$/, "");
const what = process.argv.slice(3);
const all = !what.length;
const exe = process.env.CHROME || ["/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => fs.existsSync(p));
const browser = await chromium.launch({ executablePath: exe, args: ["--no-sandbox"] });
const ctx = await browser.newContext();
// Keep the build self-contained: block anything that is not the local site (visit counters, etc.).
await ctx.route("**/*", (r) => (r.request().url().startsWith(BASE) ? r.continue() : r.abort()));

if (all || what.includes("cv")) {
  fs.mkdirSync("files/cv", { recursive: true });
  // The PDF is only rewritten when the CV text changes (not for every edit of books, music, places…).
  const HASHES = "files/cv/hashes.json";
  let hashes = {};
  try { hashes = JSON.parse(fs.readFileSync(HASHES, "utf8")); } catch (e) {}
  for (const lang of ["en", "tr", "ku"]) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/cv.html?lang=${lang}`, { waitUntil: "networkidle" });
    await page.waitForFunction((l) => document.body.dataset.ready === l && !document.querySelector("#cv .loading"), lang, { timeout: 30000 });
    await page.evaluate(() => document.fonts.ready);
    const out = `files/cv/Elham-Tahsin-Yasin-CV-${lang.toUpperCase()}.pdf`;
    const html = await page.evaluate(() => { const c = document.querySelector("#cv").cloneNode(true); c.querySelectorAll(".foot").forEach((x) => x.remove()); return c.innerHTML; });
    const photoFile = (html.match(/<img src="(img\/[^"?]+)/) || [])[1];
    const hash = crypto.createHash("sha256").update(html).update(fs.readFileSync("cv.html")).update(photoFile && fs.existsSync(photoFile) ? fs.readFileSync(photoFile) : "").digest("hex").slice(0, 16);
    if (hashes[lang] === hash && fs.existsSync(out)) { console.log("CV", lang, "unchanged"); await page.close(); continue; }
    hashes[lang] = hash;
    await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
    console.log("CV", out, fs.statSync(out).size, "bytes");
    await page.close();
  }
  fs.writeFileSync(HASHES, JSON.stringify(hashes, null, 1) + "\n");
}
if (all || what.includes("og")) await previewCards();
await browser.close();

// ------------------------------------------------------------------ link preview cards (1200 × 630)
async function previewCards() {
  const data = JSON.parse(fs.readFileSync("data/content.json", "utf8"));
  const PP = require(process.cwd() + "/assets/paperpage.js");
  const win = { I18N: null };
  vm.runInNewContext(fs.readFileSync("assets/i18n.js", "utf8") + "\n" + fs.readFileSync("assets/i18n-extra.js", "utf8"), { window: win });
  const T = win.I18N.en.pages;
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const p = data.profile || {};
  const role = "Assistant Professor of Computer Engineering · Sinop University";
  const photo = `${BASE}/${p.photo && /^img\//.test(p.photo) ? p.photo : "img/photo.jpg"}`;
  const css = `<link rel="stylesheet" href="${BASE}/assets/vendor/fonts.css"><style>
    *{box-sizing:border-box;margin:0}
    body{width:1200px;height:630px;overflow:hidden;font-family:Caladea,Cambria,serif;color:#fff;background:#2f5a42}
    .c{position:relative;width:1200px;height:630px;padding:64px 70px;background:radial-gradient(circle at 85% 20%,#5d9474 0,transparent 45%),linear-gradient(135deg,#2f5a42 0%,#467e5d 100%);display:flex;flex-direction:column}
    .c::after{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.07) 1.5px,transparent 1.5px);background-size:26px 26px}
    .site{font-size:26px;letter-spacing:.04em;color:#c9e4d5;display:flex;align-items:center;gap:14px;position:relative;z-index:1}
    .mark{width:46px;height:46px;border-radius:12px;background:#fff;color:#2f5a42;display:grid;place-items:center;font-weight:700;font-size:20px}
    .bar{width:90px;height:6px;border-radius:3px;background:#e9a0a4;margin:34px 0 26px;position:relative;z-index:1}
    h1{font-size:68px;line-height:1.06;max-width:700px;position:relative;z-index:1}
    .sub{font-size:30px;line-height:1.35;color:#e3efe7;max-width:730px;margin-top:18px;position:relative;z-index:1}
    .who{margin-top:auto;position:relative;z-index:1}.who b{font-size:32px;display:block}.who span{font-size:23px;color:#c9e4d5}
    .ph{position:absolute;right:70px;top:150px;width:300px;height:300px;border-radius:50%;object-fit:cover;border:8px solid rgba(255,255,255,.9);box-shadow:0 20px 50px rgba(0,0,0,.3);z-index:1}
    .paper h1{font-size:50px;line-height:1.14;max-width:1040px;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden}
    .paper .meta{font-size:25px;color:#f9d8d5;margin-top:4px;position:relative;z-index:1;letter-spacing:.02em}
    .paper .au{font-size:25px;color:#e3efe7;margin-top:22px;max-width:1040px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative;z-index:1}
    .paper .ph{width:120px;height:120px;top:auto;bottom:56px;border-width:5px}
    .paper .who{padding-right:150px}
  </style>`;
  const cards = [];
  const pageCard = (key, title, sub) => cards.push([`img/og/${key}.jpg`, `${css}<div class="c"><div class="site"><span class="mark">EY</span>elhamty.github.io</div><div class="bar"></div>
      <h1>${esc(title)}</h1><p class="sub">${esc(sub)}</p><div class="who"><b>Dr. Elham Tahsin Yasin</b><span>${esc(role)}</span></div><img class="ph" src="${photo}"></div>`]);
  pageCard("home", "Dr. Elham Tahsin Yasin", "Deep learning, medical & dental imaging and computer vision for food and agriculture");
  for (const k of ["publications", "citations", "coauthors", "projects", "demos", "talks", "teaching", "students", "experience", "certificates", "books", "art", "music", "travel"]) pageCard(k, T[k], T[k + "Sub"]);
  pageCard("cv", "Curriculum vitae", "Education, experience, publications, projects and teaching — in English, Turkish and Kurdish");
  const TYPE = { article: "Journal article", conference: "Conference paper", chapter: "Book chapter", thesis: "Thesis", patent: "Patent" };
  for (const x of (data.publications || []).filter(PP.hasPage)) {
    const au = PP.authorsOf(x);
    cards.push([`img/og/paper/${String(x.id).replace(/[^A-Za-z0-9_-]/g, "")}.jpg`, `${css}<div class="c paper"><div class="site"><span class="mark">EY</span>elhamty.github.io</div><div class="bar"></div>
      <p class="meta">${esc([TYPE[x.type] || "Publication", x.year, x.venue].filter(Boolean).join(" · "))}</p><h1>${esc(x.title)}</h1>
      <p class="au">${esc(au.slice(0, 6).join(", ") + (au.length > 6 ? ", et al." : ""))}</p>
      <div class="who"><b>Dr. Elham Tahsin Yasin</b><span>${esc(role)}</span></div><img class="ph" src="${photo}"></div>`]);
  }
  fs.mkdirSync("img/og/paper", { recursive: true });
  const HASHES = "img/og/hashes.json";
  let hashes = {};
  try { hashes = JSON.parse(fs.readFileSync(HASHES, "utf8")); } catch (e) {}
  const keep = new Set(cards.map(([f]) => f));
  for (const f of fs.readdirSync("img/og/paper")) if (!keep.has("img/og/paper/" + f)) { fs.unlinkSync("img/og/paper/" + f); delete hashes["img/og/paper/" + f]; }
  const page = await ctx.newPage();
  await page.setViewportSize({ width: 1200, height: 630 });
  let made = 0;
  for (const [file, html] of cards) {
    const hash = crypto.createHash("sha256").update(html.split(BASE).join("")).update(fs.existsSync(photo.replace(BASE + "/", "")) ? fs.readFileSync(photo.replace(BASE + "/", "")) : "").digest("hex").slice(0, 16);
    if (hashes[file] === hash && fs.existsSync(file)) continue;
    await page.goto(`${BASE}/robots.txt`);
    await page.setContent(html, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: file, type: "jpeg", quality: 84 });
    hashes[file] = hash; made++;
  }
  await page.close();
  fs.writeFileSync(HASHES, JSON.stringify(Object.fromEntries(Object.entries(hashes).filter(([f]) => keep.has(f)).sort()), null, 1) + "\n");
  console.log(`Preview cards: ${cards.length} in total, ${made} (re)made`);
}

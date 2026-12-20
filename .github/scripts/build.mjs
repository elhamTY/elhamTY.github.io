// Builds files that need a real browser (run by .github/workflows/build.yml, or locally):
//   files/cv/Elham-Tahsin-Yasin-CV-EN|TR|KU.pdf  – the CV page printed to PDF
// Usage: node build.mjs <site-url> [cv]   (the site folder must be served at <site-url>)
import fs from "node:fs";
import crypto from "node:crypto";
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
    const hash = crypto.createHash("sha256").update(html).digest("hex").slice(0, 16);
    if (hashes[lang] === hash && fs.existsSync(out)) { console.log("CV", lang, "unchanged"); await page.close(); continue; }
    hashes[lang] = hash;
    await page.pdf({ path: out, format: "A4", printBackground: true, preferCSSPageSize: true });
    console.log("CV", out, fs.statSync(out).size, "bytes");
    await page.close();
  }
  fs.writeFileSync(HASHES, JSON.stringify(hashes, null, 1) + "\n");
}
await browser.close();

// Checks that every uploaded file the site points to (files/… and img/… in data/content.json) really exists.
// Writes local.md and sets the step output "missing".
import fs from "node:fs";

const data = JSON.parse(fs.readFileSync("data/content.json", "utf8"));
const refs = new Map(); // path -> where it is used
(function walk(v, where) {
  if (typeof v === "string") { if (/^(files|img)\//.test(v)) refs.set(v.split(/[?#]/)[0], where); return; }
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, where));
  if (v && typeof v === "object") for (const [k, x] of Object.entries(v)) walk(x, where || k);
})(data, "");

const missing = [...refs].filter(([p]) => !fs.existsSync(decodeURIComponent(p)));
const md = missing.length
  ? `### Missing uploaded files (${missing.length})\n\nThese files are listed in your content but are not in the repository. Upload them again in the admin page, or remove the link.\n\n` +
    missing.map(([p, w]) => `- \`${p}\` (in **${w}**)`).join("\n") + "\n"
  : "";
fs.writeFileSync("local.md", md);
console.log(`${refs.size} uploaded files checked, ${missing.length} missing`);
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `missing=${missing.length}\n`);

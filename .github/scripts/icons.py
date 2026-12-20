"""Makes a small icon kit with only the Font Awesome and Academicons icons this site uses.
Run it after adding a new icon to the code:  python3 .github/scripts/icons.py   (needs: pip install fonttools brotli)
Writes assets/vendor/fa/css/fa-site.min.css, assets/vendor/academicons/css/ai-site.min.css and the matching
*.site.woff2 fonts. The admin page keeps the full kits (all.min.css, academicons.min.css)."""
import re, glob, os, subprocess, sys

ROOT = os.getcwd()
SRC = [f for pat in ("*.html", "paper/*.html", "assets/*.js") for f in glob.glob(os.path.join(ROOT, pat)) if "/vendor/" not in f]
text = "".join(open(f, encoding="utf-8").read() for f in SRC)
STYLE = {"solid", "regular", "brands", "classic", "sharp"}
fa_used = set(re.findall(r"\bfa-([a-z0-9-]+)", text)) - STYLE
ai_used = set(re.findall(r"\bai-([a-z0-9-]+)", text))


def trim(css_path, prefix, used, fonts, out_css):
    css = open(css_path, encoding="utf-8").read()
    head = re.match(r"\s*/\*.*?\*/\s*", css, re.S)
    banner = head.group(0) if head else ""
    rules = re.findall(r"[^{}]+\{[^{}]*\}|@keyframes[^{]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}", css[len(banner):])
    keep, cps = [], set()
    for r in rules:
        sel, body = r.split("{", 1)
        names = re.findall(r"\." + prefix + r"-([a-z0-9-]+):+before", sel)
        content = re.search(r'content:\s*"\\([0-9a-f]+)"', body)
        if names and content and all(re.fullmatch(r"\s*\." + prefix + r"-[a-z0-9-]+:+before\s*", s) for s in sel.split(",")):
            if set(names) & used:
                keep.append(r); cps.add(int(content.group(1), 16))
            continue
        if sel.strip().startswith("@font-face"):
            continue
        keep.append(r)
    faces = "".join(f'@font-face{{font-family:"{fam}";font-style:normal;font-weight:{w};font-display:block;src:url({rel}) format("woff2")}}' for fam, w, _, rel in fonts)
    open(out_css, "w", encoding="utf-8").write(banner + faces + "".join(keep))
    for fam, w, src, rel in fonts:
        out = os.path.join(os.path.dirname(out_css), rel)
        subprocess.run([sys.executable, "-m", "fontTools.subset", src, "--unicodes=" + ",".join(f"U+{c:04X}" for c in sorted(cps)),
                        "--flavor=woff2", "--output-file=" + out, "--no-hinting", "--desubroutinize"], check=True)
    return len(cps)


FA = os.path.join(ROOT, "assets/vendor/fa")
n = trim(os.path.join(FA, "css/all.min.css"), "fa", fa_used, [
    ("Font Awesome 6 Free", 900, os.path.join(FA, "webfonts/fa-solid-900.woff2"), "../webfonts/fa-solid-900.site.woff2"),
    ("Font Awesome 6 Free", 400, os.path.join(FA, "webfonts/fa-regular-400.woff2"), "../webfonts/fa-regular-400.site.woff2"),
    ("Font Awesome 6 Brands", 400, os.path.join(FA, "webfonts/fa-brands-400.woff2"), "../webfonts/fa-brands-400.site.woff2")],
    os.path.join(FA, "css/fa-site.min.css"))
AI = os.path.join(ROOT, "assets/vendor/academicons")
m = trim(os.path.join(AI, "css/academicons.min.css"), "ai", ai_used, [
    ("Academicons", 400, os.path.join(AI, "fonts/academicons.ttf"), "../fonts/academicons.site.woff2")],
    os.path.join(AI, "css/ai-site.min.css"))
print(f"Font Awesome: {len(fa_used)} names, {n} icons kept · Academicons: {len(ai_used)} names, {m} icons kept")

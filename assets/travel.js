/* "Places I have been": a map of the cities Elham has lived in, visited or travelled to for
   conferences, with a list grouped by country. */
(function () {
  "use strict";
  const TYPES = { lived: "#3f5f3a", visited: "#8e2f2a", conference: "#a87420" };
  const isDate = (v) => /^\d{4}(-\d{2}(-\d{2})?)?$/.test(String(v || "").trim());
  const whenText = (v, S) => (isDate(v) ? S.fmtDate(String(v).trim()) : S.kuNum(v || ""));
  const datesOf = (p) => [p.when, ...String(p.also || "").split(/[,;]\s*/)].map((x) => String(x || "").trim()).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x));
  const flag = (cc) => (/^[A-Za-z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : "📍");
  let map = null, layer = null, markers = [], filter = "all";
  const THEMES = ["modern", "vintage", "night"];
  // The visitor's own choice wins; otherwise Night in dark mode and Modern in light mode.
  const defTheme = () => (window.SITE_THEME && window.SITE_THEME.get() === "dark" ? "night" : "modern");
  const chosenMap = () => { try { const v = localStorage.getItem("mapTheme"); return THEMES.includes(v) ? v : ""; } catch (e) { return ""; } };
  let theme = chosenMap() || defTheme();
  document.addEventListener("site:theme", () => { if (!chosenMap() && theme !== defTheme()) { theme = defTheme(); render(); } });
  const ty = (p) => (TYPES[p.type] ? p.type : "visited");

  function countryName(p, lang) {
    if (p.countryCode) { try { return new Intl.DisplayNames([lang === "ku" ? "ckb" : lang, "en"], { type: "region" }).of(p.countryCode.toUpperCase()); } catch (e) { /* fall through */ } }
    return p.country || "";
  }

  function popup(p, S) {
    const t = S.t, esc = S.esc, note = S.tr(p.note);
    return `<div class="tp">${p.photo && S.safeUrl(p.photo) ? `<img src="${esc(p.photo)}" alt="">` : ""}
      <b>${esc(p.city)}</b><span>${flag(p.countryCode)} ${esc(countryName(p, S.lang))}</span>
      <span class="tp-type ty-${ty(p)}">${esc(t("travel.type." + (TYPES[p.type] ? p.type : "visited")))}${p.when ? " · " + esc(whenText(p.when, S)) : ""}</span>
      ${note ? `<p>${esc(note)}</p>` : ""}</div>`;
  }

  const COMPASS = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="rgba(244,232,206,.85)" stroke="#6b4a2f" stroke-width="1.5"/><circle cx="50" cy="50" r="38" fill="none" stroke="#6b4a2f" stroke-width=".8" stroke-dasharray="2 3"/>
    <path d="M50 6 L56 50 L50 94 L44 50 Z" fill="#6b4a2f"/><path d="M50 6 L56 50 L50 50 Z" fill="#8e2f2a"/><path d="M6 50 L50 44 L94 50 L50 56 Z" fill="#a08257"/>
    <circle cx="50" cy="50" r="4" fill="#f4e8ce" stroke="#6b4a2f"/><text x="50" y="4" text-anchor="middle" font-size="9" font-family="Cambria,serif" fill="#3a2413" dy="7">N</text></svg>`;
  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="travel"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    const all = (S.data.travels || []).filter((p) => isFinite(+p.lat) && isFinite(+p.lng) && p.lat !== "" && p.lng !== "");
    const places = all.filter((p) => filter === "all" || (p.type || "visited") === filter);
    const countries = {};
    all.forEach((p) => { const key = (p.countryCode || p.country || "?").toUpperCase(); (countries[key] = countries[key] || []).push(p); });
    const chip = (v, label, n) => `<button class="chip-btn${filter === v ? " on" : ""}" data-tf="${v}">${v !== "all" ? `<i class="dot ty-${v}"></i>` : ""}${esc(label)}${n != null ? ` <span>${esc(k(n))}</span>` : ""}</button>`;
    const cnt = (ty) => all.filter((p) => (p.type || "visited") === ty).length;
    box.className = "travel-root theme-" + theme;
    box.innerHTML = `
      <div class="co-stats"><div class="stat"><b>${esc(k(all.length))}</b><span>${esc(t("travel.cities"))}</span></div>
        <div class="stat"><b>${esc(k(Object.keys(countries).length))}</b><span>${esc(t("travel.countries"))}</span></div></div>
      <div class="chips-row" style="margin:0 0 14px">${chip("all", t("travel.all"))}${Object.keys(TYPES).filter(cnt).map((ty) => chip(ty, t("travel.type." + ty), cnt(ty))).join("")}</div>
      <div class="map-themes" role="group" aria-label="${esc(t("travel.style"))}"><span class="muted small">${esc(t("travel.style"))}:</span>${THEMES.map((th) => `<button class="chip-btn${theme === th ? " on" : ""}" data-theme="${th}">${esc(t("travel.theme." + th))}</button>`).join("")}</div>
      <div class="map-frame"><div id="travel-map" role="region" aria-label="${esc(t("travel.mapLabel"))}"></div>
        <div class="compass" aria-hidden="true">${COMPASS}</div>
        <div class="cartouche" aria-hidden="true"><b>${esc(t("travel.cartouche"))}</b><span>${esc(k(all.length))} ${esc(t("travel.cities"))} · ${esc(k(Object.keys(countries).length))} ${esc(t("travel.countries"))}</span></div>
        <div class="map-legend">${Object.keys(TYPES).map((ty) => `<span><i class="dot ty-${ty}"></i>${esc(t("travel.type." + ty))}</span>`).join("")}<span><i class="route"></i>${esc(t("travel.journey"))}</span></div></div>
      ${!all.length ? `<p class="lib-empty">${esc(t("travel.empty"))}</p>` : ""}
      <h2 class="mt">${esc(t("travel.byCountry"))}</h2>
      <div class="countries">${Object.entries(countries).sort((a, b) => b[1].length - a[1].length || countryName(a[1][0], S.lang).localeCompare(countryName(b[1][0], S.lang))).map(([cc, list]) =>
        `<div class="country"><h3><span class="fl">${flag(list[0].countryCode)}</span>${esc(countryName(list[0], S.lang))} <span class="muted small">${esc(k(list.length))}</span></h3>
        <div class="city-chips">${[...list].sort((a, b) => String(b.when || "").localeCompare(String(a.when || ""))).map((p) => `<button class="city" data-city="${all.indexOf(p)}"><i class="dot ty-${ty(p)}"></i>${esc(p.city)}${p.when ? `<small>${esc(whenText(p.when, S))}</small>` : ""}</button>`).join("")}</div></div>`).join("")}</div>`;
    drawMap(places, all, S);
  }

  function drawMap(places, all, S) {
    if (!window.L) return;
    const el = document.getElementById("travel-map");
    if (map) { map.remove(); map = null; }
    map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, zoomControl: true }).setView([38, 35], 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18, className: "vintage-tiles", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    layer = L.layerGroup().addTo(map);
    // journeys: places visited within a few days of each other are joined by a dotted line, like an old travel map
    const stops = [];
    all.forEach((p) => { if (places.includes(p)) datesOf(p).forEach((d) => stops.push({ d, t: Date.parse(d), p })); });
    stops.sort((a, b) => a.t - b.t);
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (a.p !== b.p && b.t - a.t <= 10 * 864e5) L.polyline([[+a.p.lat, +a.p.lng], [+b.p.lat, +b.p.lng]], { className: "journey", color: "#7a4a24", weight: 2.2, opacity: 0.8, dashArray: "2 7", lineCap: "round", interactive: false }).addTo(layer);
    }
    markers = [];
    all.forEach((p, i) => {
      if (!places.includes(p)) return;
      const big = L.divIcon({ className: "pin", html: `<span class="ty-${ty(p)}"><i class="fa-solid ${p.type === "lived" ? "fa-house" : p.type === "conference" ? "fa-microphone" : "fa-star"}"></i></span>`, iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32] });
      const small = L.divIcon({ className: "pin-dot" + (p.type === "lived" ? " lived" : ""), html: `<span class="ty-${ty(p)}"></span>`, iconSize: [14, 14], iconAnchor: [7, 7], popupAnchor: [0, -6] });
      const mk = L.marker([+p.lat, +p.lng], { icon: small, title: p.city, alt: p.city, riseOnHover: true }).bindPopup(popup(p, S)).addTo(layer);
      mk._icons = { big, small };
      markers[i] = mk;
    });
    const pts = places.map((p) => [+p.lat, +p.lng]);
    if (pts.length > 1) map.fitBounds(pts, { paddingTopLeft: [70, 90], paddingBottomRight: [110, 60], maxZoom: 6 });
    else if (pts.length === 1) map.setView(pts[0], 6);
    el.addEventListener("click", () => map.scrollWheelZoom.enable(), { once: true });
    // small dots when zoomed out (many places close together), full pins when zoomed in
    const sizeIcons = () => { const z = map.getZoom(); markers.forEach((m) => m && m.setIcon(z >= 6 ? m._icons.big : m._icons.small)); };
    map.on("zoomend", sizeIcons); sizeIcons();
  }

  document.addEventListener("click", (e) => {
    const th = e.target.closest("[data-theme]");
    if (th) { theme = th.dataset.theme; try { localStorage.setItem("mapTheme", theme); } catch (_) {} render(); return; }
    const f = e.target.closest("[data-tf]");
    if (f) { filter = f.dataset.tf; render(); return; }
    const c = e.target.closest("[data-city]");
    if (c && map) {
      const i = +c.dataset.city, m = markers[i];
      if (!m) { filter = "all"; render(); }
      const mk = markers[i];
      if (mk) { document.getElementById("travel-map").scrollIntoView({ behavior: "smooth", block: "center" }); map.flyTo(mk.getLatLng(), 8, { duration: 0.8 }); setTimeout(() => mk.openPopup(), 850); }
    }
  });
  document.addEventListener("site:render", render);
})();

/* "Places I have been": a map of the cities Elham has lived in, visited or travelled to for
   conferences, with a list grouped by country. */
(function () {
  "use strict";
  const TYPES = { lived: "#467e5d", visited: "#b5555a", conference: "#c58b2b" };
  const flag = (cc) => (/^[A-Za-z]{2}$/.test(cc || "") ? String.fromCodePoint(...[...cc.toUpperCase()].map((c) => 127397 + c.charCodeAt(0))) : "📍");
  let map = null, layer = null, markers = [], filter = "all";

  function countryName(p, lang) {
    if (p.countryCode) { try { return new Intl.DisplayNames([lang === "ku" ? "ckb" : lang, "en"], { type: "region" }).of(p.countryCode.toUpperCase()); } catch (e) { /* fall through */ } }
    return p.country || "";
  }

  function popup(p, S) {
    const t = S.t, esc = S.esc, note = S.tr(p.note);
    return `<div class="tp">${p.photo && S.safeUrl(p.photo) ? `<img src="${esc(p.photo)}" alt="">` : ""}
      <b>${esc(p.city)}</b><span>${flag(p.countryCode)} ${esc(countryName(p, S.lang))}</span>
      <span class="tp-type" style="--c:${TYPES[p.type] || TYPES.visited}">${esc(t("travel.type." + (TYPES[p.type] ? p.type : "visited")))}${p.when ? " · " + esc(S.kuNum(p.when)) : ""}</span>
      ${note ? `<p>${esc(note)}</p>` : ""}</div>`;
  }

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="travel"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    const all = (S.data.travels || []).filter((p) => isFinite(+p.lat) && isFinite(+p.lng) && p.lat !== "" && p.lng !== "");
    const places = all.filter((p) => filter === "all" || (p.type || "visited") === filter);
    const countries = {};
    all.forEach((p) => { const key = (p.countryCode || p.country || "?").toUpperCase(); (countries[key] = countries[key] || []).push(p); });
    const chip = (v, label, n) => `<button class="chip-btn${filter === v ? " on" : ""}" data-tf="${v}">${v !== "all" ? `<i class="dot" style="background:${TYPES[v]}"></i>` : ""}${esc(label)}${n != null ? ` <span>${esc(k(n))}</span>` : ""}</button>`;
    const cnt = (ty) => all.filter((p) => (p.type || "visited") === ty).length;
    box.innerHTML = `
      <div class="co-stats"><div class="stat"><b>${esc(k(all.length))}</b><span>${esc(t("travel.cities"))}</span></div>
        <div class="stat"><b>${esc(k(Object.keys(countries).length))}</b><span>${esc(t("travel.countries"))}</span></div></div>
      <div class="chips-row" style="margin:0 0 14px">${chip("all", t("travel.all"))}${Object.keys(TYPES).filter(cnt).map((ty) => chip(ty, t("travel.type." + ty), cnt(ty))).join("")}</div>
      <div class="map-frame"><div id="travel-map" role="region" aria-label="${esc(t("travel.mapLabel"))}"></div></div>
      ${!all.length ? `<p class="lib-empty">${esc(t("travel.empty"))}</p>` : ""}
      <h2 class="mt">${esc(t("travel.byCountry"))}</h2>
      <div class="countries">${Object.entries(countries).sort((a, b) => b[1].length - a[1].length || countryName(a[1][0], S.lang).localeCompare(countryName(b[1][0], S.lang))).map(([cc, list]) =>
        `<div class="country"><h3><span class="fl">${flag(list[0].countryCode)}</span>${esc(countryName(list[0], S.lang))} <span class="muted small">${esc(k(list.length))}</span></h3>
        <div class="city-chips">${list.map((p) => `<button class="city" data-city="${all.indexOf(p)}"><i class="dot" style="background:${TYPES[p.type] || TYPES.visited}"></i>${esc(p.city)}</button>`).join("")}</div></div>`).join("")}</div>`;
    drawMap(places, all, S);
  }

  function drawMap(places, all, S) {
    if (!window.L) return;
    const el = document.getElementById("travel-map");
    if (map) { map.remove(); map = null; }
    map = L.map(el, { scrollWheelZoom: false, worldCopyJump: true, zoomControl: true }).setView([38, 35], 4);
    L.tileLayer("https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png", {
      subdomains: "abcd", maxZoom: 18, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    }).addTo(map);
    layer = L.layerGroup().addTo(map);
    markers = [];
    all.forEach((p, i) => {
      if (!places.includes(p)) return;
      const c = TYPES[p.type] || TYPES.visited;
      const icon = L.divIcon({ className: "pin", html: `<span style="--c:${c}"><i class="fa-solid ${p.type === "lived" ? "fa-house" : p.type === "conference" ? "fa-microphone" : "fa-location-dot"}"></i></span>`, iconSize: [30, 38], iconAnchor: [15, 36], popupAnchor: [0, -32] });
      markers[i] = L.marker([+p.lat, +p.lng], { icon, title: p.city, alt: p.city }).bindPopup(popup(p, S)).addTo(layer);
    });
    const pts = places.map((p) => [+p.lat, +p.lng]);
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 6 });
    else if (pts.length === 1) map.setView(pts[0], 6);
    el.addEventListener("click", () => map.scrollWheelZoom.enable(), { once: true });
  }

  document.addEventListener("click", (e) => {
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

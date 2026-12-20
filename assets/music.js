/* "Record player": Elham's favourite songs as vinyl records. Choosing a sleeve puts the record on
   the turntable; Play opens the song's YouTube or Spotify player (when the link allows it). */
(function () {
  "use strict";
  const state = { sel: -1, playing: false, genre: "all" };

  function embedOf(link) {
    const u = String(link || "").trim();
    let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/|music\.youtube\.com\/watch\?(?:.*&)?v=)([A-Za-z0-9_-]{11})/);
    if (m) return { kind: "youtube", src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`, h: 200 };
    m = u.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(track|album|playlist|episode)\/([A-Za-z0-9]+)/);
    if (m) return { kind: "spotify", src: `https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator`, h: m[1] === "track" ? 152 : 352 };
    return null;
  }
  // a YouTube song without its own cover uses the video's thumbnail
  const ytId = (link) => { const m = String(link || "").match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/); return m ? m[1] : ""; };
  const coverOf = (s, S) => (s.cover && S.safeUrl(s.cover) ? s.cover : ytId(s.link) ? `https://i.ytimg.com/vi/${ytId(s.link)}/mqdefault.jpg` : "");
  const serviceName = (link) => /youtu/.test(link) ? "YouTube" : /spotify/.test(link) ? "Spotify" : /apple\.com/.test(link) ? "Apple Music" : /soundcloud/.test(link) ? "SoundCloud" : "";

  function turntable(song, S) {
    const t = S.t, esc = S.esc;
    const cov = song ? coverOf(song, S) : "";
    const label = cov ? `<img src="${esc(cov)}" alt="">` : `<span class="lbl-text">${song ? esc(song.title) : "♪"}</span>`;
    return `<div class="deck${state.playing ? " playing" : ""}${song ? " loaded" : ""}">
      <div class="plinth-top">
        <div class="platter"><div class="vinyl"><div class="label">${label}</div><div class="spindle"></div></div></div>
        <div class="tonearm" aria-hidden="true"><div class="pivot"></div><div class="arm"></div><div class="head"></div></div>
        <div class="knobs" aria-hidden="true"><span></span><span></span><span class="led"></span></div>
      </div>
      <div class="brandplate">ELHAM · HI-FI</div>
    </div>`;
  }

  function nowPlaying(song, S) {
    const t = S.t, esc = S.esc;
    if (!song) return `<div class="np empty"><i class="fa-solid fa-record-vinyl"></i> ${esc(t("music.pick"))}</div>`;
    const emb = embedOf(song.link), note = S.tr(song.note), svc = serviceName(song.link || "");
    const info = [song.album, song.year && S.kuNum(song.year), song.language && t("books.lang." + song.language), song.genre].filter(Boolean).join(" · ");
    return `<div class="np">
      <p class="eyebrow">${esc(t(state.playing ? "music.nowPlaying" : "music.onDeck"))}</p>
      <h2>${esc(song.title)}</h2><p class="artist">${esc(song.artist || "")}</p>${info ? `<p class="muted small">${esc(info)}</p>` : ""}
      ${note ? `<p class="np-note">“${esc(note)}”</p>` : ""}
      <div class="np-btns">
        ${emb ? (state.playing ? `<button class="btn" data-stop><i class="fa-solid fa-stop"></i>${esc(t("music.stop"))}</button>` : `<button class="btn primary" data-play><i class="fa-solid fa-play"></i>${esc(t("music.play"))}</button>`) : ""}
        ${song.link && S.safeUrl(song.link) ? `<a class="btn" href="${esc(song.link)}" target="_blank" rel="noopener"><i class="fa-solid fa-arrow-up-right-from-square"></i>${esc(svc ? t("music.openIn") + " " + svc : t("music.listen"))}</a>` : ""}
      </div>
      ${emb && state.playing ? `<div class="embed"><iframe src="${esc(emb.src)}" height="${emb.h}" title="${esc(song.title)}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" referrerpolicy="strict-origin-when-cross-origin"></iframe></div>` : ""}
    </div>`;
  }

  function render() {
    const S = window.SITE, box = document.querySelector('[data-bind="records"]');
    if (!S || !box || !S.data) return;
    const t = S.t, esc = S.esc, k = S.kuNum;
    const songs = S.data.music || [];
    const song = songs[state.sel];
    const groupOf = (s) => s.genre || (s.language ? t("books.lang." + s.language) : "");
    const genres = [...new Set(songs.map(groupOf).filter(Boolean))];
    const shown = songs.map((s, i) => ({ ...s, _i: i })).filter((s) => state.genre === "all" || groupOf(s) === state.genre);
    const sleeve = (s) => `<button class="sleeve${s._i === state.sel ? " on" : ""}" data-song="${s._i}" aria-label="${esc(s.title)} — ${esc(s.artist || "")}">
        <span class="cover">${coverOf(s, S) ? `<img src="${esc(coverOf(s, S))}" alt="" loading="lazy">` : `<span class="gen" style="--h:${(s.title || "").length * 37 % 360}"><i class="fa-solid fa-music"></i></span>`}<span class="disc"></span></span>
        <span class="s-t">${esc(s.title)}</span><span class="s-a">${esc(s.artist || "")}</span></button>`;
    box.innerHTML = `<div class="music-room">
      <div class="player-col">${turntable(song, S)}${nowPlaying(song, S)}</div>
      <div class="crate-col">
        <h2>${esc(t("music.crate"))}${songs.length ? ` <span class="muted small">(${esc(k(songs.length))})</span>` : ""}</h2>
        ${genres.length > 1 ? `<div class="chips-row" style="margin-bottom:14px"><button class="chip-btn${state.genre === "all" ? " on" : ""}" data-genre="all">${esc(t("music.all"))}</button>${genres.map((g) => `<button class="chip-btn${state.genre === g ? " on" : ""}" data-genre="${esc(g)}">${esc(g)}</button>`).join("")}</div>` : ""}
        ${songs.length ? `<div class="crate">${shown.map(sleeve).join("")}</div>` : `<div class="crate empty-crate">${[0, 1, 2].map(() => `<div class="sleeve ghost"><span class="cover"><span class="gen"><i class="fa-solid fa-record-vinyl"></i></span></span></div>`).join("")}</div><p class="lib-empty">${esc(t("music.empty"))}</p>`}
      </div></div>`;
  }

  document.addEventListener("click", (e) => {
    const s = e.target.closest("[data-song]");
    if (s) { const i = Number(s.dataset.song); if (i !== state.sel) { state.sel = i; state.playing = false; } render(); const d = document.querySelector(".deck"); if (d && window.innerWidth < 900) d.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (e.target.closest("[data-play]")) { state.playing = true; render(); return; }
    if (e.target.closest("[data-stop]")) { state.playing = false; render(); return; }
    const g = e.target.closest("[data-genre]");
    if (g) { state.genre = g.dataset.genre; render(); }
  });
  document.addEventListener("site:render", render);
})();

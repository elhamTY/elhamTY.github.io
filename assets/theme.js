/* Light / dark theme. Loaded in <head> so the right colours are used before the page is drawn.
   Follows the visitor's system setting until they press the moon/sun button; their choice is remembered. */
(function () {
  "use strict";
  var KEY = "theme", root = document.documentElement, mq = null;
  try { mq = window.matchMedia("(prefers-color-scheme: dark)"); } catch (e) {}
  function saved() { try { var v = localStorage.getItem(KEY); return v === "dark" || v === "light" ? v : null; } catch (e) { return null; } }
  function system() { return mq && mq.matches ? "dark" : "light"; }
  function label(t) {
    var L = { en: ["Dark mode", "Light mode"], tr: ["Koyu tema", "Açık tema"], ku: ["ڕووکاری تاریک", "ڕووکاری ڕووناک"] };
    var l = root.lang === "ckb" ? "ku" : (L[root.lang] ? root.lang : "en");
    return L[l][t === "dark" ? 1 : 0];
  }
  function apply(t, announce) {
    root.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]');
    if (m) m.setAttribute("content", t === "dark" ? "#121815" : "#467e5d");
    var btns = document.querySelectorAll(".theme-btn");
    for (var i = 0; i < btns.length; i++) {
      btns[i].setAttribute("aria-pressed", t === "dark" ? "true" : "false");
      btns[i].setAttribute("aria-label", label(t)); btns[i].title = label(t);
      btns[i].innerHTML = t === "dark" ? '<i class="fa-solid fa-sun" aria-hidden="true"></i>' : '<i class="fa-solid fa-moon" aria-hidden="true"></i>';
    }
    if (announce) try { document.dispatchEvent(new CustomEvent("site:theme", { detail: t })); } catch (e) {}
  }
  apply(saved() || system(), false);
  if (mq) { var f = function () { if (!saved()) apply(system(), true); }; mq.addEventListener ? mq.addEventListener("change", f) : mq.addListener(f); }
  document.addEventListener("click", function (e) {
    var b = e.target.closest ? e.target.closest(".theme-btn") : null;
    if (!b) return;
    var t = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem(KEY, t); } catch (_) {}
    apply(t, true);
  });
  document.addEventListener("DOMContentLoaded", function () { apply(root.getAttribute("data-theme"), false); });
  document.addEventListener("site:render", function () { apply(root.getAttribute("data-theme"), false); });
  window.SITE_THEME = { get: function () { return root.getAttribute("data-theme"); }, chosen: function () { return !!saved(); } };
})();

/* Tür / alt tip seçici: seçilen türe özel paneli açar, adres çubuğuna #tip-<id> yazar. */
(function () {
  "use strict";

  function setHash(hash) {
    try {
      var base = location.pathname + location.search;
      if (hash) history.replaceState(null, "", base + "#" + hash);
      else history.replaceState(null, "", base);
    } catch (e) {}
  }

  function initGuide(guide) {
    var buttons = Array.prototype.slice.call(guide.querySelectorAll("[data-tg-type]"));
    var panels = Array.prototype.slice.call(guide.querySelectorAll("[data-tg-panel]"));
    var empty = guide.querySelector("[data-tg-empty]");
    if (!buttons.length) return;

    function panelFor(type) {
      for (var i = 0; i < panels.length; i++) {
        if (panels[i].getAttribute("data-tg-panel") === type) return panels[i];
      }
      return null;
    }

    function deactivate(writeHash) {
      buttons.forEach(function (b) {
        b.setAttribute("aria-selected", "false");
        b.classList.remove("is-active");
        b.setAttribute("tabindex", "-1");
      });
      panels.forEach(function (p) { p.hidden = true; });
      if (empty) empty.hidden = false;
      if (writeHash) setHash("");
    }

    function activate(type, opts) {
      opts = opts || {};
      var panel = panelFor(type);
      if (!panel) return false;
      buttons.forEach(function (b) {
        var on = b.getAttribute("data-tg-type") === type;
        b.setAttribute("aria-selected", on ? "true" : "false");
        b.classList.toggle("is-active", on);
        b.setAttribute("tabindex", on ? "0" : "-1");
      });
      panels.forEach(function (p) { p.hidden = p !== panel; });
      if (empty) empty.hidden = true;
      if (opts.writeHash !== false) setHash("tip-" + type);
      if (opts.scroll) {
        var r = panel.getBoundingClientRect();
        if (r.top < 64 || r.top > window.innerHeight - 180) {
          try { panel.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) { panel.scrollIntoView(); }
        }
      }
      return true;
    }

    buttons.forEach(function (b, idx) {
      b.setAttribute("tabindex", "-1");
      b.addEventListener("click", function () {
        var type = b.getAttribute("data-tg-type");
        if (b.getAttribute("aria-selected") === "true") deactivate(true);
        else activate(type, { writeHash: true, scroll: true });
      });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        var next = buttons[(idx + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length];
        next.focus();
        activate(next.getAttribute("data-tg-type"), { writeHash: true, scroll: false });
      });
    });

    panels.forEach(function (p) {
      var close = p.querySelector("[data-tg-close]");
      if (close) {
        close.addEventListener("click", function () {
          deactivate(true);
          var active = guide.querySelector(".tg-btn");
          if (active) active.focus();
        });
      }
    });

    // Sayfa açılışında #tip-<id> varsa ilgili türü aç
    function openFromHash() {
      var h = (location.hash || "").replace(/^#/, "");
      if (h.indexOf("tip-") !== 0) return false;
      var type = h.slice(4);
      if (!panelFor(type)) return false;
      return activate(type, { writeHash: false, scroll: true });
    }
    if (!openFromHash()) deactivate(false);
    window.addEventListener("hashchange", function () {
      if (!openFromHash()) {
        var h = location.hash || "";
        if (!/^#tip-/.test(h)) deactivate(false);
      }
    });
  }

  function initAll() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-type-guide]"), initGuide);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initAll);
  else initAll();
})();

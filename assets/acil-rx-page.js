/* Order ve reçete sayfası: semptom seçici, arama ve order/reçete kartlarına atlama. */
(function () {
  "use strict";
  var list = document.getElementById("rxScnList");
  var wrap = document.getElementById("rxScnPanels");
  if (!list || !wrap) return;
  var buttons = Array.prototype.slice.call(list.querySelectorAll("[data-scn-btn]"));
  var panels = Array.prototype.slice.call(wrap.querySelectorAll("[data-scn-panel]"));
  var search = document.getElementById("rxFlowSearch");
  var count = document.getElementById("rxFlowCount");

  function fold(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" }[c] || c); })
      .replace(/\s+/g, " ").trim();
  }
  function panelFor(id) {
    for (var i = 0; i < panels.length; i++) if (panels[i].getAttribute("data-scn-panel") === id) return panels[i];
    return null;
  }
  function select(id, writeHash) {
    if (!panelFor(id)) return;
    buttons.forEach(function (b) {
      var on = b.getAttribute("data-scn-btn") === id;
      b.classList.toggle("active", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.setAttribute("tabindex", on ? "0" : "-1");
    });
    panels.forEach(function (p) { p.hidden = p.getAttribute("data-scn-panel") !== id; });
    if (writeHash) {
      try { history.replaceState(null, "", "#semptom-" + id); } catch (e) {}
    }
    if (window.matchMedia && window.matchMedia("(max-width: 820px)").matches) {
      var p = panelFor(id);
      if (p) { try { p.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (e) {} }
    }
  }

  buttons.forEach(function (b, idx) {
    b.setAttribute("tabindex", "0");
    b.addEventListener("click", function () { select(b.getAttribute("data-scn-btn"), true); });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp" && e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      var visible = buttons.filter(function (x) { return !x.hidden && !x.classList.contains("rx-search-hidden"); });
      if (!visible.length) return;
      var cur = visible.indexOf(b);
      var dir = (e.key === "ArrowDown" || e.key === "ArrowRight") ? 1 : -1;
      var next = visible[(cur + dir + visible.length) % visible.length];
      next.focus();
      select(next.getAttribute("data-scn-btn"), true);
    });
  });

  // Arama: semptom adı + anahtar kelimeler + panel içeriği (kırmızı bayrak/order/ilaç adları)
  function applyFilter() {
    var q = fold(search ? search.value : "");
    var tokens = q ? q.split(" ").filter(Boolean) : [];
    var visible = [];
    buttons.forEach(function (b) {
      var id = b.getAttribute("data-scn-btn");
      var p = panelFor(id);
      var hay = fold(b.textContent + " " + (p ? p.textContent : ""));
      var ok = tokens.every(function (t) { return hay.indexOf(t) !== -1; });
      b.hidden = !ok;
      b.classList.toggle("rx-search-hidden", !ok);
      if (ok) visible.push(id);
    });
    if (count) count.textContent = tokens.length ? (visible.length + " semptom eşleşmesi") : (buttons.length + " semptom");
    if (visible.length) {
      var active = buttons.filter(function (b) { return b.classList.contains("active"); })[0];
      if (!active || active.hidden) select(visible[0], false);
    }
  }
  if (search) {
    var timer = null;
    search.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(applyFilter, 90);
    });
  }
  applyFilter();

  // Order / reçete kartına atlarken vurgula
  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a[href^='#order-'], a[href^='#rx-']") : null;
    if (!a) return;
    var id = (a.getAttribute("href") || "").slice(1);
    var card = document.getElementById(id);
    if (!card) return;
    card.classList.remove("rx-flash");
    void card.offsetWidth;
    card.classList.add("rx-flash");
    setTimeout(function () { card.classList.remove("rx-flash"); }, 1600);
  });

  // Sayfa açılışında #semptom-<id> veya #scn-<id> desteği
  var h = (location.hash || "").replace(/^#/, "");
  if (h.indexOf("semptom-") === 0) {
    // Arama alanı doluysa temizle ki hedef görünür olsun
    if (search && search.value) { search.value = ""; applyFilter(); }
    select(h.slice(8), false);
  } else if (h.indexOf("scn-") === 0) {
    select(h.slice(4), false);
  }
})();

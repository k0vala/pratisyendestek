(function () {
  "use strict";
  var grid = document.getElementById("rgGrid");
  if (!grid) return;
  var cards = Array.prototype.slice.call(grid.querySelectorAll(".rg-card"));
  var search = document.getElementById("rgSearch");
  var countEl = document.getElementById("rgCount");
  var emptyEl = document.getElementById("rgEmpty");
  var tabs = Array.prototype.slice.call(document.querySelectorAll(".rg-tab[data-rg-group]"));
  var toggleAll = document.getElementById("rgToggleAll");
  var activeGroup = "all";
  var lastOpenAll = false;

  function fold(s) {
    return String(s || "").toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" }[c] || c); })
      .replace(/\s+/g, " ").trim();
  }
  function matches(card) {
    var g = card.getAttribute("data-groups") || "";
    if (activeGroup !== "all" && (" " + g + " ").indexOf(" " + activeGroup + " ") === -1) return false;
    var q = fold(search && search.value);
    if (!q) return true;
    var hay = card.getAttribute("data-search") || "";
    var terms = q.split(" ").filter(Boolean);
    for (var i = 0; i < terms.length; i++) if (hay.indexOf(terms[i]) === -1) return false;
    return true;
  }
  function apply() {
    var shown = 0;
    cards.forEach(function (card) {
      var ok = matches(card);
      card.hidden = !ok;
      if (ok) shown++;
    });
    if (countEl) countEl.textContent = shown + " / " + cards.length + " başlık";
    if (emptyEl) emptyEl.hidden = shown !== 0;
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () {
      activeGroup = tab.getAttribute("data-rg-group") || "all";
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", on ? "true" : "false");
      });
      apply();
    });
  });
  if (search) search.addEventListener("input", apply);
  if (toggleAll) {
    toggleAll.addEventListener("click", function () {
      lastOpenAll = !lastOpenAll;
      cards.forEach(function (card) { if (!card.hidden) card.open = lastOpenAll; });
      toggleAll.textContent = lastOpenAll ? "Tümünü kapat" : "Tümünü aç";
    });
  }
  // Kart başlığına tıklayınca açılan details otomatik gridde tam satıra yayılır; hash ile gelindiyse aç ve kaydır
  function openFromHash() {
    if (!location.hash) return;
    var id = location.hash.slice(1);
    var el = document.getElementById(id);
    if (el && el.classList.contains("rg-card")) {
      el.open = true;
      setTimeout(function () { el.scrollIntoView({ block: "start", behavior: "smooth" }); }, 50);
    } else if (id === "aciller" || id === "poliklinik") {
      var btn = document.querySelector('.rg-tab[data-rg-group="' + (id === "aciller" ? "acil" : "poliklinik") + '"]');
      if (btn) btn.click();
    }
  }
  window.addEventListener("hashchange", openFromHash);
  // Dış bağlantıdan açılan kartta kapanınca bilgi verme yok; ilk yükleme
  apply();
  openFromHash();
})();

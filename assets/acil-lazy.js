/* Acil Hekimliği — büyük veri dosyalarını (terim/ilaç kartları) yalnızca gerektiğinde yükler */
(function () {
  "use strict";
  var loading = {};
  function load(src) {
    if (!src) return Promise.reject(new Error("boş kaynak"));
    if (loading[src]) return loading[src];
    loading[src] = new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(src); };
      s.onerror = function () {
        delete loading[src];
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("yüklenemedi: " + src));
      };
      document.head.appendChild(s);
    });
    return loading[src];
  }
  var FOLD_MAP = { "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" };
  function foldKey(s) {
    return String(s == null ? "" : s).toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) { return FOLD_MAP[c] || c; })
      .replace(/\s+/g, " ").trim();
  }
  function bucketOf(key) {
    var c = foldKey(key).charAt(0);
    return /[a-z0-9]/.test(c) ? c : "0";
  }
  function withGlobal(src, name) {
    if (window[name]) return Promise.resolve(window[name]);
    return load(src).then(function () { return window[name] || {}; });
  }
  function termChunk(key) {
    if (window.ACIL_TERM_RICH && window.ACIL_TERM_RICH[foldKey(key)]) return Promise.resolve();
    return load("assets/terms/t-" + bucketOf(key) + ".js");
  }
  function drugChunk(key) {
    if (window.ACIL_DRUG_RICH && window.ACIL_DRUG_RICH[foldKey(key)]) return Promise.resolve();
    return load("assets/drugs/d-" + bucketOf(key) + ".js");
  }
  function idle(fn, timeout) {
    if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: timeout || 2500 });
    else setTimeout(fn, Math.min(timeout || 800, 900));
  }
  window.ACIL_LAZY = {
    load: load,
    foldKey: foldKey,
    bucketOf: bucketOf,
    terms: function () { return withGlobal("assets/acil-terms.js", "ACIL_TERMS"); },
    drugs: function () { return withGlobal("assets/acil-drugs.js", "ACIL_DRUGS"); },
    termChunk: termChunk,
    drugChunk: drugChunk,
    idle: idle
  };
})();

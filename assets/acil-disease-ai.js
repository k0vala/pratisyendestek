/* Acil Hekimliği — hastalık sayfası "Hastaya özel AI değerlendirmesi" paneli */
(function () {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function asList(v, max) {
    if (!Array.isArray(v)) return [];
    return v.map(function (x) { return String(x == null ? "" : x).replace(/\s+/g, " ").trim(); }).filter(Boolean).slice(0, max || 8);
  }
  function bucketOf(id) {
    var c = String(id || "").toLowerCase().charAt(0);
    return /[a-z0-9]/.test(c) ? c : "0";
  }
  function loadScript(src) {
    if (window.ACIL_LAZY && window.ACIL_LAZY.load) return window.ACIL_LAZY.load(src);
    return new Promise(function (resolve, reject) {
      var s = document.createElement("script");
      s.src = src;
      s.async = true;
      s.onload = function () { resolve(src); };
      s.onerror = function () {
        if (s.parentNode) s.parentNode.removeChild(s);
        reject(new Error("yüklenemedi: " + src));
      };
      document.head.appendChild(s);
    });
  }
  function ensureContext(id) {
    var cache = window.ACIL_DISEASE_AI_CTX;
    if (cache && cache[id]) return Promise.resolve(cache[id]);
    return loadScript("assets/ai-ctx/ai-ctx-" + bucketOf(id) + ".js").then(function () {
      var c2 = window.ACIL_DISEASE_AI_CTX;
      return c2 && c2[id] ? c2[id] : "";
    });
  }
  function copyText(text, done) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, done);
      return;
    }
    try {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    } catch (e) {}
    done();
  }

  function init() {
    var panel = document.querySelector("[data-patient-ai]");
    if (!panel) return;
    var diseaseId = panel.getAttribute("data-disease-id") || "";
    var diseaseName = panel.getAttribute("data-disease-name") || "";
    var input = document.getElementById("patientAiInput");
    var consent = document.getElementById("patientAiConsent");
    var runBtn = document.getElementById("patientAiRun");
    var clearBtn = document.getElementById("patientAiClear");
    var resultEl = document.getElementById("patientAiResult");
    var aiUrl = String(window.ACIL_AI_URL || "https://acil-bot.burakalp61-bc0.workers.dev").replace(/\/$/, "");
    if (!input || !runBtn || !resultEl || !diseaseId) return;
    var running = false;
    var lastText = "";

    function setStatus(html, cls) {
      resultEl.hidden = false;
      resultEl.className = "pai-result" + (cls ? " " + cls : "");
      resultEl.innerHTML = html;
    }
    function clearStatus() {
      resultEl.hidden = true;
      resultEl.className = "pai-result";
      resultEl.innerHTML = "";
      lastText = "";
    }
    function autoResize() {
      try {
        input.style.height = "auto";
        input.style.height = Math.min(input.scrollHeight || 96, 260) + "px";
      } catch (e) {}
    }

    // Panel açıldığında bağlam parçasını arka planda getir (ilk AI isteği beklemesin).
    panel.addEventListener("toggle", function () {
      if (panel.open) {
        ensureContext(diseaseId).catch(function () {});
        autoResize();
      }
    });

    Array.prototype.forEach.call(panel.querySelectorAll("[data-pai-chip]"), function (btn) {
      btn.addEventListener("click", function () {
        var txt = btn.getAttribute("data-pai-chip") || "";
        var v = input.value || "";
        var start = typeof input.selectionStart === "number" ? input.selectionStart : v.length;
        var end = typeof input.selectionEnd === "number" ? input.selectionEnd : v.length;
        var before = v.slice(0, start), after = v.slice(end);
        var pre = before && !/\n\s*$/.test(before) ? "\n" : "";
        input.value = before + pre + txt + after;
        var pos = (before + pre + txt).length;
        try { input.focus(); input.setSelectionRange(pos, pos); } catch (e) {}
        autoResize();
      });
    });

    input.addEventListener("input", autoResize);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        run();
      }
    });

    function block(title, items, cls) {
      if (!items.length) return "";
      return '<div class="pai-block' + (cls ? " " + cls : "") + '"><h4>' + title + '</h4><ul>' +
        items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    }
    function buildCopyText(data) {
      var lines = [(data.diseaseName || diseaseName) + " — Hastaya özel AI değerlendirmesi"];
      if (data.ozet) lines.push("", "Kısa değerlendirme:", data.ozet);
      function addList(title, items) {
        if (!items.length) return;
        lines.push("", title + ":");
        items.forEach(function (x) { lines.push("- " + x); });
      }
      addList("Hasta değişkenleri", data.hastaDegiskenleri);
      addList("Kırmızı uyarılar", data.kirmiziUyarilar);
      addList("Tedavi ve yönetim uyarlamaları", data.uyarlamalar);
      addList("Güvenlik / kontrendikasyon / etkileşim", data.guvenlik);
      addList("Alternatifler / kaçınılması gerekenler", data.alternatifler);
      addList("İzlem, sevk ve taburculuk", data.izlem);
      addList("Eksik bilgi / netleştirilmesi gerekenler", data.eksikBilgi);
      if (data.literatur) lines.push("", "Literatür / kılavuz perspektifi:", data.literatur);
      lines.push("", "Not: AI klinik karar desteğidir; doz ve tedavi kararı hekim doğrulamasıyla verilir.");
      return lines.join("\n");
    }
    function renderResult(j) {
      var data = {
        diseaseName: diseaseName,
        ozet: String(j.ozet || "").replace(/\s+/g, " ").trim(),
        hastaDegiskenleri: asList(j.hastaDegiskenleri, 8),
        uyarlamalar: asList(j.uyarlamalar, 8),
        guvenlik: asList(j.guvenlik, 8),
        alternatifler: asList(j.alternatifler, 8),
        izlem: asList(j.izlem, 8),
        kirmiziUyarilar: asList(j.kirmiziUyarilar, 8),
        eksikBilgi: asList(j.eksikBilgi, 8),
        literatur: String(j.literatur || "").replace(/\s+/g, " ").trim()
      };
      lastText = buildCopyText(data);
      var html = '<div class="ai-panel-head"><strong>🤖 Hastaya özel AI değerlendirmesi · ' + esc(diseaseName) + '</strong>' +
        '<span class="pai-head-tools"><span class="ai-cache">' + (j.cached ? "önbellekten" : "yeni yanıt") + (j.model ? " · " + esc(j.model) : "") + '</span>' +
        '<button type="button" class="pai-copy" id="patientAiCopy">Kopyala</button></span></div>';
      html += '<p class="ai-note">Bu hastalık sayfasının tam içeriği + tıbbi literatür/kılavuz bilgisi ile üretildi; AI önerisi hekim kararının yerine geçmez.</p>';
      if (data.ozet) html += '<div class="pai-block pai-summary"><h4>📌 Kısa değerlendirme</h4><p>' + esc(data.ozet) + '</p></div>';
      if (data.hastaDegiskenleri.length) {
        html += '<div class="pai-block"><h4>🧬 Ele alınan hasta değişkenleri</h4><div class="pai-tags">' +
          data.hastaDegiskenleri.map(function (x) { return '<span class="pai-tag">' + esc(x) + '</span>'; }).join("") +
          '</div></div>';
      }
      html += block("🚩 Kırmızı uyarılar / acil dikkat", data.kirmiziUyarilar, "pai-block-red");
      html += block("🛠️ Tedavi ve yönetim uyarlamaları", data.uyarlamalar, "pai-block-main");
      html += block("⚠️ Güvenlik, kontrendikasyon ve etkileşim", data.guvenlik, "pai-block-warn");
      html += block("🔄 Alternatifler / kaçınılması gerekenler", data.alternatifler);
      html += block("👁️ İzlem, sevk ve taburculuk", data.izlem);
      html += block("❓ Eksik bilgi / netleştirilmesi gerekenler", data.eksikBilgi);
      if (data.literatur) html += '<div class="pai-block pai-block-lit"><h4>📚 Literatür / kılavuz perspektifi</h4><p>' + esc(data.literatur) + '</p></div>';
      if (!data.ozet && !data.uyarlamalar.length && !data.guvenlik.length && !data.literatur) {
        html += '<div class="pai-block"><p>AI anlamlı bir öneri döndürmedi; hasta değişkenlerini daha açık yazıp tekrar dene.</p></div>';
      }
      html += '<p class="pai-result-foot">Klinik karar desteği; doz/kontrendikasyon ve tedavi kararı hekim tarafından SmPC, kurum protokolü ve gerekirse uzman konsültasyonu ile doğrulanır.</p>';
      setStatus(html, "is-ok");
      var copyBtn = document.getElementById("patientAiCopy");
      if (copyBtn) copyBtn.addEventListener("click", function () {
        if (!lastText) return;
        copyText(lastText, function () {
          copyBtn.textContent = "Kopyalandı";
          setTimeout(function () { copyBtn.textContent = "Kopyala"; }, 1500);
        });
      });
    }

    function run() {
      if (running) return;
      if (!consent || !consent.checked) {
        setStatus('<div class="ai-error">AI değerlendirmesi için önce onay kutusunu işaretle. Onay vermeden hasta metni cihazdan çıkmaz.</div>', "is-warn");
        return;
      }
      var text = String(input.value || "").trim();
      if (text.length < 3) {
        setStatus('<div class="ai-error">Önce hastadaki değişkenleri yaz (yaş, komorbidite, renal/karaciğer durumu, ilaçlar, vital bulgular…).</div>', "is-warn");
        return;
      }
      if (text.length > 2000) text = text.slice(0, 2000);
      running = true;
      var oldLabel = runBtn.textContent;
      runBtn.disabled = true;
      runBtn.textContent = "AI değerlendiriyor…";
      setStatus('<div class="ai-loading">Bu hastalık sayfasının içeriği ve tıbbi literatür bilgisi değerlendiriliyor… (10–40 sn)</div>', "");
      ensureContext(diseaseId).then(function (ctx) {
        if (!ctx) throw new Error("Bu hastalık için AI bağlamı bulunamadı.");
        return fetch(aiUrl + "/disease-ai", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ diseaseId: diseaseId, diseaseName: diseaseName, text: text, context: ctx })
        });
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j || {} }; }, function () { return { ok: false, status: r.status, json: {} }; });
      }).then(function (out) {
        var j = out.json || {};
        if (!out.ok || !j.ok) {
          var msg = "AI şu an yanıt veremedi; lütfen biraz sonra tekrar dene.";
          if (j.error === "rate_limit") msg = "AI limiti doldu (" + esc(j.reason || "limit") + ")." + (j.retryAfter ? " Yaklaşık " + esc(String(j.retryAfter)) + " saniye sonra tekrar dene." : "") + " Klinik değerlendirme sayfadaki verilerle devam eder.";
          else if (j.error === "origin_not_allowed") msg = "Bu adres AI sunucusuna erişemiyor (origin izni yok).";
          else if (j.error === "ai_disabled") msg = "AI şu an kapalı.";
          else if (j.error === "context_too_large") msg = "Hastalık bağlamı sunucu sınırını aştı.";
          else if (j.error === "text_too_long") msg = "Hasta metni çok uzun; kısaltıp tekrar dene.";
          return setStatus('<div class="ai-error">' + msg + '</div>', "is-warn");
        }
        renderResult(j);
      }).catch(function (err) {
        var msg = String(err && err.message || "");
        if (/bağlamı bulunamadı/.test(msg)) setStatus('<div class="ai-error">Hastalık AI bağlamı yüklenemedi; bağlantını kontrol edip tekrar dene.</div>', "is-warn");
        else if (/yüklenemedi|Failed to fetch|NetworkError|Load failed/i.test(msg)) setStatus('<div class="ai-error">AI sunucusuna veya bağlam dosyasına ulaşılamadı (çevrimdışı olabilirsin).</div>', "is-warn");
        else setStatus('<div class="ai-error">AI isteği tamamlanamadı; lütfen tekrar dene.</div>', "is-warn");
      }).then(function () {
        running = false;
        runBtn.disabled = false;
        runBtn.textContent = oldLabel;
      });
    }

    runBtn.addEventListener("click", run);
    if (clearBtn) clearBtn.addEventListener("click", function () {
      input.value = "";
      try { input.style.height = ""; } catch (e) {}
      clearStatus();
      input.focus();
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

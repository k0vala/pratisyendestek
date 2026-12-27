/* Acil Hekimliği — hastalık sayfası "Hastaya özel AI değerlendirmesi" aşamalı takip paneli */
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
  function shortStageTitle(title, idx) {
    var t = String(title || "").replace(/\s+/g, " ").trim();
    t = t.replace(/^(?:aşama|asama|stage)?\s*\d+\s*[\.\)\-—–:]?\s*(?:aşama|asama|stage)?\s*[—–:\-]?\s*/i, "").trim();
    return t || ("Aşama " + (idx + 1));
  }
  var DECISIONS = {
    takip: { label: "Takip sürüyor", cls: "pai-dec-takip" },
    yogunlestir: { label: "Yoğunlaştır / YB değerlendir", cls: "pai-dec-yogunlestir" },
    yatir: { label: "Yatış gerekli", cls: "pai-dec-yatir" },
    konsultasyon: { label: "Konsültasyon gerekli", cls: "pai-dec-konsultasyon" },
    taburcu: { label: "Taburcu uygun", cls: "pai-dec-taburcu" },
    belirsiz: { label: "Ek bilgi gerekli", cls: "pai-dec-belirsiz" }
  };
  function decisionInfo(k) {
    return DECISIONS[k] || DECISIONS.takip;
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
    var statusEl = document.getElementById("patientAiStatus");
    var resultEl = document.getElementById("patientAiResult");
    var labelEl = document.getElementById("patientAiLabel");
    var aiUrl = String(window.ACIL_AI_URL || "https://acil-bot.burakalp61-bc0.workers.dev").replace(/\/$/, "");
    if (!input || !runBtn || !resultEl || !diseaseId) return;
    var initialPlaceholder = input.getAttribute("placeholder") || "";
    var initialRunLabel = runBtn.textContent;
    var stages = [];
    var running = false;

    function setStatus(html, cls) {
      if (!statusEl) return;
      statusEl.hidden = false;
      statusEl.className = "pai-status" + (cls ? " " + cls : "");
      statusEl.innerHTML = html;
    }
    function clearStatus() {
      if (!statusEl) return;
      statusEl.hidden = true;
      statusEl.className = "pai-status";
      statusEl.innerHTML = "";
    }
    function autoResize() {
      try {
        input.style.height = "auto";
        input.style.height = Math.min(input.scrollHeight || 96, 260) + "px";
      } catch (e) {}
    }
    function updateControls() {
      var has = stages.length > 0;
      if (labelEl) labelEl.textContent = has ? "Yeni veri / sonraki aşama notu" : "Hasta değişkenleri / hekim notu";
      if (runBtn && !running) runBtn.textContent = has ? "▶ Yeni veriyle ilerlet" : initialRunLabel;
      input.setAttribute("placeholder", has
        ? "Yeni veriyi gir: ör. 30 dk sonra TA 118/72, nabız 86, SpO2 %96, ağrı 1/10; adrenalin IM yapıldı, 500 mL sıvı verildi, EKG çekildi…"
        : initialPlaceholder);
      if (clearBtn) clearBtn.textContent = has ? "Yeni hasta / sıfırla" : "Temizle";
    }

    function block(title, items, cls) {
      if (!items.length) return "";
      return '<div class="pai-block' + (cls ? " " + cls : "") + '"><h4>' + title + '</h4><ul>' +
        items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    }
    function decisionBadge(karar) {
      var d = decisionInfo(karar);
      return '<span class="pai-decision ' + d.cls + '">' + esc(d.label) + '</span>';
    }
    function copyStageText(stage, idx) {
      var r = stage.result || {};
      var title = shortStageTitle(r.asamaAdi, idx);
      var d = decisionInfo(r.karar);
      var lines = [
        "[" + diseaseName + " · Aşama " + (idx + 1) + " · " + title + "]",
        "Karar: " + d.label + (stage.timeLabel ? " · " + stage.timeLabel : ""),
        "",
        "Hekim girdisi: " + stage.data
      ];
      if (r.ozet) lines.push("", "Kısa değerlendirme:", r.ozet);
      function addList(t, items) {
        if (!items || !items.length) return;
        lines.push("", t + ":");
        items.forEach(function (x) { lines.push("- " + x); });
      }
      addList("Ele alınan hasta değişkenleri", r.hastaDegiskenleri);
      addList("Yapılanlar / uygulananlar", r.yapilanlar);
      addList("Yeni verilerin yorumu / tedavi yanıtı", r.yanit);
      addList("Bu aşamada uygulanacaklar / uyarlamalar", r.uyarlamalar);
      addList("Devam eden takip / sürdürülecekler", r.devamEdilecekler);
      addList("Sonraki aşamaya geçiş", r.sonrakiAsamayaGecis);
      addList("Kırmızı uyarılar", r.kirmiziUyarilar);
      addList("Güvenlik / kontrendikasyon / etkileşim", r.guvenlik);
      addList("Alternatifler / kaçınılması gerekenler", r.alternatifler);
      addList("Eksik bilgi / netleştirilecekler", r.eksikBilgi);
      if (r.literatur) lines.push("", "Literatür / kılavuz perspektifi:", r.literatur);
      lines.push("", "Not: AI klinik karar desteğidir; doz ve tedavi kararı hekim doğrulamasıyla verilir.");
      return lines.join("\n");
    }
    function renderStageBody(stage, idx) {
      var r = stage.result || {};
      var html = '<div class="pai-stage-actions"><span class="pai-stage-meta">' + esc(stage.timeLabel || "") + '</span>' +
        '<button type="button" class="pai-copy" data-stage-copy="' + idx + '">Aşamayı kopyala</button></div>';
      html += '<div class="pai-stage-data"><span class="pai-stage-data-lbl">Hekim girdisi:</span> ' + esc(stage.data) + '</div>';
      if (r.ozet) html += '<div class="pai-block pai-summary"><h4>📌 Bu aşamanın özeti</h4><p>' + esc(r.ozet) + '</p></div>';
      if (r.hastaDegiskenleri && r.hastaDegiskenleri.length) {
        html += '<div class="pai-block"><h4>🧬 Ele alınan hasta değişkenleri</h4><div class="pai-tags">' +
          r.hastaDegiskenleri.map(function (x) { return '<span class="pai-tag">' + esc(x) + '</span>'; }).join("") + '</div></div>';
      }
      html += block("🧾 Yapılanlar / uygulananlar", r.yapilanlar || [], "pai-block-done");
      html += block("📈 Yeni verilerin yorumu / tedavi yanıtı", r.yanit || [], "pai-block-trend");
      html += block("🛠️ Bu aşamada uygulanacaklar / uyarlamalar", r.uyarlamalar || [], "pai-block-main");
      html += block("⏳ Devam eden takip / sürdürülecekler", r.devamEdilecekler || (r.izlem || []), "pai-block-follow");
      html += block("⏭️ Sonraki aşamaya geçiş", r.sonrakiAsamayaGecis || [], "pai-block-next");
      html += block("🚩 Kırmızı uyarılar / acil dikkat", r.kirmiziUyarilar || [], "pai-block-red");
      html += block("⚠️ Güvenlik, kontrendikasyon ve etkileşim", r.guvenlik || [], "pai-block-warn");
      html += block("🔄 Alternatifler / kaçınılması gerekenler", r.alternatifler || []);
      html += block("❓ Eksik bilgi / netleştirilmesi gerekenler", r.eksikBilgi || []);
      if (r.literatur) html += '<div class="pai-block pai-block-lit"><h4>📚 Literatür / kılavuz perspektifi</h4><p>' + esc(r.literatur) + '</p></div>';
      var hasCore = r.ozet || (r.uyarlamalar && r.uyarlamalar.length) || (r.devamEdilecekler && r.devamEdilecekler.length) || (r.yanit && r.yanit.length) || r.literatur;
      if (!hasCore) html += '<div class="pai-block"><p>AI bu aşama için anlamlı bir öneri döndürmedi; yeni veriyi daha açık yazıp tekrar dene.</p></div>';
      return html;
    }
    function renderStages() {
      if (!stages.length) {
        resultEl.hidden = true;
        resultEl.className = "pai-stages";
        resultEl.innerHTML = "";
        return;
      }
      var html = '<div class="pai-flow" aria-label="Hasta aşamaları">';
      stages.forEach(function (s, i) {
        var r = s.result || {};
        var d = decisionInfo(r.karar);
        var title = shortStageTitle(r.asamaAdi, i);
        if (i) html += '<span class="pai-flow-arrow" aria-hidden="true">→</span>';
        html += '<button type="button" class="pai-flow-step ' + (i === stages.length - 1 ? "is-current " : "") + d.cls + '" data-stage-jump="' + i + '" title="' + esc(title) + '"><b>' + (i + 1) + '</b><span>' + esc(title) + '</span></button>';
      });
      html += '</div>';
      for (var idx = stages.length - 1; idx >= 0; idx--) {
        var s = stages[idx];
        var r = s.result || {};
        var d = decisionInfo(r.karar);
        var isCurrent = idx === stages.length - 1;
        var title = shortStageTitle(r.asamaAdi, idx);
        var head = '<summary class="pai-stage-head"><span class="pai-stage-no">Aşama ' + (idx + 1) + '</span>' +
          '<strong class="pai-stage-title">' + esc(title) + '</strong>' + decisionBadge(r.karar) +
          '<span class="pai-stage-meta">' + esc(s.timeLabel || "") + '</span></summary>';
        html += '<details class="pai-stage ' + (isCurrent ? "is-current " : "is-old ") + d.cls + '" data-stage-index="' + idx + '"' + (isCurrent ? " open" : "") + '>' +
          head + '<div class="pai-stage-body">' + renderStageBody(s, idx) + '</div></details>';
      }
      html += '<p class="pai-result-foot">Klinik karar desteği; doz/kontrendikasyon ve tedavi kararı hekim tarafından SmPC, kurum protokolü ve gerekirse uzman konsültasyonu ile doğrulanır.</p>';
      resultEl.hidden = false;
      resultEl.className = "pai-stages";
      resultEl.innerHTML = html;
      updateControls();
    }
    function historyPayload() {
      var recent = stages.slice(-6);
      var offset = stages.length - recent.length;
      return recent.map(function (s, k) {
        var r = s.result || {};
        return {
          asama: offset + k + 1,
          veri: s.data,
          ai: {
            asamaAdi: r.asamaAdi || "",
            karar: r.karar || "",
            ozet: r.ozet || "",
            yapilanlar: r.yapilanlar || [],
            yanit: r.yanit || [],
            uyarlamalar: r.uyarlamalar || [],
            devamEdilecekler: r.devamEdilecekler || [],
            sonrakiAsamayaGecis: r.sonrakiAsamayaGecis || [],
            kirmiziUyarilar: r.kirmiziUyarilar || [],
            eksikBilgi: r.eksikBilgi || []
          }
        };
      });
    }
    function normalizeResult(j) {
      return {
        asamaAdi: String(j.asamaAdi || j.asama_adi || "").trim(),
        karar: String(j.karar || "takip").trim() || "takip",
        ozet: String(j.ozet || "").replace(/\s+/g, " ").trim(),
        hastaDegiskenleri: asList(j.hastaDegiskenleri, 8),
        yapilanlar: asList(j.yapilanlar, 8),
        yanit: asList(j.yanit || j.tedaviYaniti, 8),
        uyarlamalar: asList(j.uyarlamalar, 8),
        devamEdilecekler: asList(j.devamEdilecekler || j.izlem, 8),
        sonrakiAsamayaGecis: asList(j.sonrakiAsamayaGecis || j.sonrakiAsama, 8),
        kirmiziUyarilar: asList(j.kirmiziUyarilar, 8),
        guvenlik: asList(j.guvenlik, 8),
        alternatifler: asList(j.alternatifler, 8),
        eksikBilgi: asList(j.eksikBilgi, 8),
        literatur: String(j.literatur || "").replace(/\s+/g, " ").trim(),
        model: j.model || "",
        cached: !!j.cached
      };
    }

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

    resultEl.addEventListener("click", function (e) {
      var copyBtn = e.target.closest ? e.target.closest("[data-stage-copy]") : null;
      if (copyBtn) {
        var ci = Number(copyBtn.getAttribute("data-stage-copy"));
        if (stages[ci]) {
          var txt = copyStageText(stages[ci], ci);
          copyText(txt, function () {
            copyBtn.textContent = "Kopyalandı";
            setTimeout(function () { copyBtn.textContent = "Aşamayı kopyala"; }, 1500);
          });
        }
        return;
      }
      var jump = e.target.closest ? e.target.closest("[data-stage-jump]") : null;
      if (jump) {
        var ji = jump.getAttribute("data-stage-jump");
        var card = resultEl.querySelector('details[data-stage-index="' + ji + '"]');
        if (card) {
          card.open = true;
          try { card.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch (err) { card.scrollIntoView(); }
        }
      }
    });

    function run() {
      if (running) return;
      if (!consent || !consent.checked) {
        setStatus('<div class="ai-error">AI değerlendirmesi için önce onay kutusunu işaretle. Onay vermeden hasta metni cihazdan çıkmaz.</div>', "is-warn");
        return;
      }
      var text = String(input.value || "").trim();
      if (text.length < 3) {
        setStatus('<div class="ai-error">' + (stages.length ? 'Önce yeni veriyi yaz (vital, lab, tedavi yanıtı, yapılan işlemler…).' : 'Önce hastadaki değişkenleri yaz (yaş, komorbidite, renal/karaciğer durumu, ilaçlar, vital bulgular…).') + '</div>', "is-warn");
        return;
      }
      if (text.length > 2000) text = text.slice(0, 2000);
      var stageNo = stages.length + 1;
      running = true;
      runBtn.disabled = true;
      runBtn.textContent = "AI değerlendiriyor…";
      setStatus('<div class="ai-loading">' + (stageNo === 1 ? "Bu hastalık sayfasının içeriği ve tıbbi literatür bilgisiyle ilk aşama değerlendiriliyor…" : "Yeni veri önceki aşamalarla karşılaştırılıyor, hasta akışı güncelleniyor…") + ' (10–40 sn)</div>', "");
      ensureContext(diseaseId).then(function (ctx) {
        if (!ctx) throw new Error("Bu hastalık için AI bağlamı bulunamadı.");
        var payload = { diseaseId: diseaseId, diseaseName: diseaseName, text: text, context: ctx, asama: stageNo };
        if (stages.length) payload.history = historyPayload();
        return fetch(aiUrl + "/disease-ai", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(payload)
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
        var now = new Date();
        var timeLabel = "";
        try { timeLabel = now.toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" }); } catch (e) {}
        stages.push({ data: text, result: normalizeResult(j), time: now, timeLabel: timeLabel });
        input.value = "";
        try { input.style.height = "auto"; } catch (e) {}
        clearStatus();
        renderStages();
      }).catch(function (err) {
        var msg = String(err && err.message || "");
        if (/bağlamı bulunamadı/.test(msg)) setStatus('<div class="ai-error">Hastalık AI bağlamı yüklenemedi; bağlantını kontrol edip tekrar dene.</div>', "is-warn");
        else if (/yüklenemedi|Failed to fetch|NetworkError|Load failed/i.test(msg)) setStatus('<div class="ai-error">AI sunucusuna veya bağlam dosyasına ulaşılamadı (çevrimdışı olabilirsin).</div>', "is-warn");
        else setStatus('<div class="ai-error">AI isteği tamamlanamadı; lütfen tekrar dene.</div>', "is-warn");
      }).then(function () {
        running = false;
        runBtn.disabled = false;
        updateControls();
      });
    }

    runBtn.addEventListener("click", run);
    if (clearBtn) clearBtn.addEventListener("click", function () {
      if (stages.length && typeof window.confirm === "function" && !window.confirm("Tüm hasta aşamaları silinecek. Emin misin?")) return;
      stages = [];
      input.value = "";
      try { input.style.height = ""; } catch (e) {}
      clearStatus();
      renderStages();
      updateControls();
      input.focus();
    });
    updateControls();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

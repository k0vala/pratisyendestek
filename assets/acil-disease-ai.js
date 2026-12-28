/* Acil Hekimliği — hastalık sayfası "Hastaya özel AI değerlendirmesi" aşamalı takip + kısa soru paneli */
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
  function decisionInfo(k) { return DECISIONS[k] || DECISIONS.takip; }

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
    var entries = [];
    var running = false;

    function stageEntries() { return entries.filter(function (x) { return x.kind === "stage"; }); }
    function lastStageNo() { var s = stageEntries(); return s.length ? s[s.length - 1].asama : 0; }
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
      var has = entries.length > 0;
      if (labelEl) labelEl.textContent = has ? "Yeni veri veya kısa soru" : "Hasta değişkenleri / ilk değerlendirme";
      if (runBtn && !running) runBtn.textContent = has ? "▶ Gönder / ilerlet" : initialRunLabel;
      input.setAttribute("placeholder", has
        ? "Yeni veri gir (TA, SpO2, lab, yapılan işlem…) veya kısa bir soru sor: ör. “Şu an ne yapmalıyım?”"
        : initialPlaceholder);
      if (clearBtn) clearBtn.textContent = has ? "Yeni hasta / sıfırla" : "Temizle";
    }
    function block(title, items, cls) {
      if (!items || !items.length) return "";
      return '<div class="pai-block' + (cls ? " " + cls : "") + '"><h4>' + title + '</h4><ul>' +
        items.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></div>";
    }
    function decisionBadge(karar) {
      var d = decisionInfo(karar);
      return '<span class="pai-decision ' + d.cls + '">' + esc(d.label) + '</span>';
    }
    function stageCopyText(entry, idx) {
      var r = entry.result || {};
      var title = shortStageTitle(r.asamaAdi, entry.asama - 1);
      var d = decisionInfo(r.karar);
      if (entry.kind === "qa") {
        var qa = ["[" + diseaseName + " · Soru" + (entry.asama ? " · Aşama " + entry.asama : "") + "]", "Soru: " + entry.data];
        if (r.cevap && r.cevap.length) { qa.push("", "Yanıt:"); r.cevap.forEach(function (x) { qa.push("- " + x); }); }
        if (r.hatirlatma && r.hatirlatma.length) { qa.push("", "Hatırlatma:"); r.hatirlatma.forEach(function (x) { qa.push("- " + x); }); }
        if (r.literatur) qa.push("", "Literatür notu: " + r.literatur);
        return qa.join("\n");
      }
      var lines = ["[" + diseaseName + " · Aşama " + entry.asama + " · " + title + "]", "Karar: " + d.label + (entry.timeLabel ? " · " + entry.timeLabel : ""), "", "Hekim girdisi: " + entry.data];
      if (r.ozet) lines.push("", "Özet: " + r.ozet);
      function addList(t, items) { if (!items || !items.length) return; lines.push("", t + ":"); items.forEach(function (x) { lines.push("- " + x); }); }
      addList("Yeni / değişen", r.yeni);
      addList("Bu aşamada yapılanlar", r.yapilanlar);
      addList("Şimdi yapılacaklar / hekim order'ları", r.plan);
      addList("Hemşireye order / takip", r.hemsire);
      addList("Tetkik ve konsültasyon order'ları", r.tetkik);
      addList("Acilde beklerken / köprü planı", r.beklerken);
      addList("Devam eden takip", r.devam);
      addList("Sonraki adım", r.sonrakiAdim);
      addList("Uyarılar", r.uyarilar);
      addList("Hatırlatma / eksik", r.hatirlatma);
      if (r.literatur) lines.push("", "Literatür notu: " + r.literatur);
      lines.push("", "Not: AI klinik karar desteğidir; doz ve tedavi kararı hekim doğrulamasıyla verilir.");
      return lines.join("\n");
    }
    function renderQA(entry, idx, newest) {
      var r = entry.result || {};
      var html = '<article class="pai-qa' + (newest ? " is-current" : "") + '" data-entry-index="' + idx + '">' +
        '<div class="pai-stage-head"><span class="pai-qa-tag">❓ Soru</span>' + decisionBadge(r.karar) +
        '<span class="pai-stage-meta">' + esc(entry.timeLabel || "") + '</span></div>' +
        '<div class="pai-stage-body"><div class="pai-stage-actions"><button type="button" class="pai-copy" data-copy-index="' + idx + '">Kopyala</button></div>' +
        '<div class="pai-stage-data"><span class="pai-stage-data-lbl">Soru:</span> ' + esc(entry.data) + '</div>';
      html += block("💬 Yanıt", r.cevap, "pai-block-answer");
      if (r.hatirlatma && r.hatirlatma.length) html += block("📌 Hatırlatma / eksik", r.hatirlatma, "pai-block-remind");
      if (r.literatur) html += '<div class="pai-block pai-block-lit"><h4>📚 Literatür notu</h4><p>' + esc(r.literatur) + '</p></div>';
      if (!(r.cevap && r.cevap.length) && !(r.hatirlatma && r.hatirlatma.length)) html += '<div class="pai-block"><p>AI bu soruya net yanıt veremedi; soruyu biraz daha açık yazıp tekrar dene.</p></div>';
      html += '</div></article>';
      return html;
    }
    function renderStage(entry, idx, isCurrent) {
      var r = entry.result || {};
      var title = shortStageTitle(r.asamaAdi, entry.asama - 1);
      var head = '<summary class="pai-stage-head"><span class="pai-stage-no">Aşama ' + entry.asama + '</span>' +
        '<strong class="pai-stage-title">' + esc(title) + '</strong>' + decisionBadge(r.karar) +
        '<span class="pai-stage-meta">' + esc(entry.timeLabel || "") + '</span></summary>';
      var body = '<div class="pai-stage-actions"><button type="button" class="pai-copy" data-copy-index="' + idx + '">Aşamayı kopyala</button></div>' +
        '<div class="pai-stage-data"><span class="pai-stage-data-lbl">Hekim girdisi:</span> ' + esc(entry.data) + '</div>';
      if (r.ozet) body += '<div class="pai-block pai-summary"><h4>📌 Özet</h4><p>' + esc(r.ozet) + '</p></div>';
      body += block("📈 Yeni / değişen", r.yeni, "pai-block-trend");
      body += block("🛠️ Şimdi yapılacaklar / hekim order'ları", r.plan, "pai-block-main");
      body += block("💉 Hemşireye order / takip", r.hemsire, "pai-block-nurse");
      body += block("🧪 Tetkik ve konsültasyon order'ları", r.tetkik, "pai-block-tests");
      body += block("🛏️ Acilde beklerken / köprü planı", r.beklerken, "pai-block-bridge");
      body += block("🧾 Bu aşamada yapılanlar", r.yapilanlar, "pai-block-done");
      body += block("⏳ Devam eden takip", r.devam, "pai-block-follow");
      body += block("⏭️ Sonraki adım", r.sonrakiAdim, "pai-block-next");
      body += block("🚩 Yeni uyarılar", r.uyarilar, "pai-block-warn");
      body += block("📌 Hatırlatma / eksik", r.hatirlatma, "pai-block-remind");
      if (r.literatur) body += '<div class="pai-block pai-block-lit"><h4>📚 Literatür notu</h4><p>' + esc(r.literatur) + '</p></div>';
      var hasCore = r.ozet || [r.yeni, r.plan, r.hemsire, r.tetkik, r.beklerken, r.yapilanlar, r.devam, r.sonrakiAdim, r.uyarilar, r.hatirlatma].some(function (a) { return a && a.length; }) || r.literatur;
      if (!hasCore) body += '<div class="pai-block"><p>AI bu aşama için anlamlı bir öneri döndürmedi; yeni veriyi daha açık yazıp tekrar dene.</p></div>';
      return '<details class="pai-stage ' + (isCurrent ? "is-current " : "is-old ") + decisionInfo(r.karar).cls + '" data-entry-index="' + idx + '"' + (isCurrent ? " open" : "") + '>' + head + '<div class="pai-stage-body">' + body + '</div></details>';
    }
    function renderEntries() {
      if (!entries.length) {
        resultEl.hidden = true;
        resultEl.className = "pai-stages";
        resultEl.innerHTML = "";
        return;
      }
      var stages = stageEntries();
      var latestIsQA = entries[entries.length - 1].kind === "qa";
      var lastStageEntry = stages.length ? stages[stages.length - 1] : null;
      var html = "";
      if (stages.length) {
        html += '<div class="pai-flow" aria-label="Hasta aşamaları">';
        stages.forEach(function (st, i) {
          var ri = entries.indexOf(st);
          var d = decisionInfo((st.result || {}).karar);
          var title = shortStageTitle((st.result || {}).asamaAdi, st.asama - 1);
          if (i) html += '<span class="pai-flow-arrow" aria-hidden="true">→</span>';
          html += '<button type="button" class="pai-flow-step ' + (st === lastStageEntry ? "is-current " : "") + d.cls + '" data-jump-index="' + ri + '" title="' + esc(title) + '"><b>' + st.asama + '</b><span>' + esc(title) + '</span></button>';
        });
        html += '</div>';
      }
      for (var idx = entries.length - 1; idx >= 0; idx--) {
        var e = entries[idx];
        if (e.kind === "qa") html += renderQA(e, idx, idx === entries.length - 1);
        else html += renderStage(e, idx, !latestIsQA && e === lastStageEntry);
      }
      html += '<p class="pai-result-foot">Klinik karar desteği; doz/kontrendikasyon ve tedavi kararı hekim tarafından SmPC, kurum protokolü ve gerekirse uzman konsültasyonu ile doğrulanır.</p>';
      resultEl.hidden = false;
      resultEl.className = "pai-stages";
      resultEl.innerHTML = html;
      updateControls();
    }
    function normalizeResult(j) {
      return {
        mod: j.mod === "soru" ? "soru" : "asama",
        asamaAdi: String(j.asamaAdi || j.asama_adi || "").trim(),
        karar: String(j.karar || "takip").trim() || "takip",
        ozet: String(j.ozet || "").replace(/\s+/g, " ").trim(),
        cevap: asList(j.cevap, 6),
        yeni: asList(j.yeni || j.yanit || j.tedaviYaniti, 6),
        yapilanlar: asList(j.yapilanlar, 6),
        plan: asList(j.plan || j.uyarlamalar, 6),
        hemsire: asList(j.hemsire || j.hemsireOrder, 6),
        tetkik: asList(j.tetkik || j.tetkikler || j.order, 6),
        beklerken: asList(j.beklerken || j.acildeBeklerken || j.acilde, 6),
        devam: asList(j.devam || j.devamEdilecekler || j.izlem, 6),
        sonrakiAdim: asList(j.sonrakiAdim || j.sonrakiAsamayaGecis, 6),
        uyarilar: asList(j.uyarilar || j.kirmiziUyarilar || j.guvenlik, 6),
        hatirlatma: asList(j.hatirlatma || j.eksikBilgi, 6),
        literatur: String(j.literatur || "").replace(/\s+/g, " ").trim(),
        model: j.model || "",
        cached: !!j.cached
      };
    }
    function historyPayload() {
      var recent = entries.slice(-5);
      return recent.map(function (e) {
        var r = e.result || {};
        return {
          asama: e.asama,
          mod: e.kind === "qa" ? "soru" : "asama",
          veri: e.data,
          ai: {
            mod: r.mod || (e.kind === "qa" ? "soru" : "asama"),
            asamaAdi: r.asamaAdi || "",
            karar: r.karar || "",
            ozet: r.ozet || "",
            cevap: r.cevap || [],
            yeni: r.yeni || [],
            yapilanlar: r.yapilanlar || [],
            plan: r.plan || [],
            hemsire: r.hemsire || [],
            tetkik: r.tetkik || [],
            beklerken: r.beklerken || [],
            devam: r.devam || [],
            sonrakiAdim: r.sonrakiAdim || [],
            uyarilar: r.uyarilar || [],
            hatirlatma: r.hatirlatma || []
          }
        };
      });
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
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); run(); }
    });
    resultEl.addEventListener("click", function (e) {
      var copyBtn = e.target.closest ? e.target.closest("[data-copy-index]") : null;
      if (copyBtn) {
        var ci = Number(copyBtn.getAttribute("data-copy-index"));
        if (entries[ci]) {
          var txt = stageCopyText(entries[ci], ci);
          copyText(txt, function () {
            var old = copyBtn.textContent;
            copyBtn.textContent = "Kopyalandı";
            setTimeout(function () { copyBtn.textContent = old; }, 1500);
          });
        }
        return;
      }
      var jump = e.target.closest ? e.target.closest("[data-jump-index]") : null;
      if (jump) {
        var ji = jump.getAttribute("data-jump-index");
        var card = resultEl.querySelector('[data-entry-index="' + ji + '"]');
        if (card) {
          if (card.tagName === "DETAILS") card.open = true;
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
        setStatus('<div class="ai-error">' + (entries.length ? 'Önce yeni veriyi veya sorunu yaz.' : 'Önce hastadaki değişkenleri yaz (yaş, komorbidite, renal/karaciğer durumu, ilaçlar, vital bulgular…).') + '</div>', "is-warn");
        return;
      }
      if (text.length > 2000) text = text.slice(0, 2000);
      var stageNo = stageEntries().length + 1;
      running = true;
      runBtn.disabled = true;
      runBtn.textContent = "AI yanıtlıyor…";
      setStatus('<div class="ai-loading">AI yanıtlıyor… (genellikle 5–15 sn)</div>', "");
      ensureContext(diseaseId).then(function (ctx) {
        if (!ctx) throw new Error("Bu hastalık için AI bağlamı bulunamadı.");
        var payload = { diseaseId: diseaseId, diseaseName: diseaseName, text: text, context: ctx, asama: stageNo };
        if (entries.length) payload.history = historyPayload();
        return fetch(aiUrl + "/disease-ai", {
          method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload)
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
        var res = normalizeResult(j);
        entries.push({
          kind: res.mod === "soru" ? "qa" : "stage",
          asama: res.mod === "soru" ? lastStageNo() : (j.asama || stageNo),
          data: text, result: res, time: now, timeLabel: timeLabel
        });
        input.value = "";
        try { input.style.height = "auto"; } catch (e) {}
        clearStatus();
        renderEntries();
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
      if (entries.length && typeof window.confirm === "function" && !window.confirm("Tüm hasta aşamaları ve soru kayıtları silinecek. Emin misin?")) return;
      entries = [];
      input.value = "";
      try { input.style.height = ""; } catch (e) {}
      clearStatus();
      renderEntries();
      updateControls();
      input.focus();
    });
    updateControls();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

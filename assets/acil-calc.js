/* Acil Hekimliği — klinik hesaplayıcılar + acil doz hesaplama */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function fmt(n, digits) {
    if (n == null || !isFinite(n)) return "—";
    var d = digits == null ? 1 : digits;
    return Number(n.toFixed(d)).toLocaleString("tr-TR", { maximumFractionDigits: d });
  }
  function has(v) { return v !== "" && v != null && !isNaN(Number(v)); }
  function num(v) { return Number(String(v).replace(",", ".")); }
  function cb(fields) { return fields.filter(function (f) { return f.type === "checkbox"; }); }

  function selectField(name, label, options, hint) {
    return { type: "select", name: name, label: label, options: options, hint: hint || "" };
  }
  function numberField(name, label, opts) {
    var f = { type: "number", name: name, label: label };
    if (opts) for (var k in opts) f[k] = opts[k];
    return f;
  }
  function checkField(name, label, hint) {
    return { type: "checkbox", name: name, label: label, hint: hint || "" };
  }

  // ------------------------------------------------------------------ hesaplayıcı tanımları
  var CALCULATORS = [
    {
      id: "gks", title: "Glasgow Koma Skalası (GKS)", category: "Nöroloji",
      terms: ["gks", "gcs", "glasgow koma skalasi", "travma gks"],
      desc: "Göz, sözel ve motor yanıtların toplamıyla bilinç düzeyini puanlar (3–15).",
      source: "Teasdale & Jennett, Lancet 1974; güncel AHA/ERC koma değerlendirme önerileri",
      fields: [
        selectField("e", "Göz açma (E)", [[4, "4 — Spontan"], [3, "3 — Sese"], [2, "2 — Ağrıya"], [1, "1 — Yok"]]),
        selectField("v", "Sözel yanıt (V)", [[5, "5 — Oryante"], [4, "4 — Konfüze"], [3, "3 — Uygunsuz kelimeler"], [2, "2 — Anlamsız sesler"], [1, "1 — Yok"]]),
        selectField("m", "Motor yanıt (M)", [[6, "6 — Komutları takip ediyor"], [5, "5 — Lokalize ediyor"], [4, "4 — Çekiyor"], [3, "3 — Fleksiyon (dekortike)"], [2, "2 — Ekstansiyon (deserebre)"], [1, "1 — Yok"]])
      ],
      compute: function (v) {
        if (!has(v.e) || !has(v.v) || !has(v.m)) return null;
        var e = num(v.e), vv = num(v.v), m = num(v.m), total = e + vv + m;
        var tone = total <= 8 ? "danger" : (total <= 12 ? "warn" : "ok");
        var yorum = total <= 8 ? "Ağır bilinç bozukluğu: hava yolu korunamaz, entübasyon/YB değerlendirmesi gerekir." :
          (total <= 12 ? "Orta bilinç bozukluğu: yakın izlem ve altta yatan nedenin acil araştırılması." :
            "Hafif bilinç bozukluğu veya normal düzey; yine de nörolojik değişim için seri izlem yap.");
        return { value: total, unit: "/15", display: "GKS " + total, tone: tone,
          text: "Göz " + e + " + Sözel " + vv + " + Motor " + m + " = " + total + ". " + yorum + " Entübe hastada sözel yanıt 1T olarak kaydedilir; sedasyon/paralizi skoru etkiler." };
      }
    },
    {
      id: "qsofa", title: "qSOFA", category: "Sepsis / Enfeksiyon",
      terms: ["qsofa"],
      desc: "Yatak başında sepsis riskini tarayan 3 kriterli skor.",
      source: "Sepsis-3: Singer et al., JAMA 2016",
      fields: [
        checkField("rr", "Solunum sayısı ≥22/dk"),
        checkField("mental", "Bilinç değişikliği (GKS <15)"),
        checkField("sbp", "Sistolik kan basıncı ≤100 mmHg")
      ],
      compute: function (v) {
        var score = (v.rr ? 1 : 0) + (v.mental ? 1 : 0) + (v.sbp ? 1 : 0);
        var high = score >= 2;
        return { value: score, unit: "/3", display: "qSOFA " + score, tone: high ? "danger" : "ok",
          text: high ? "≥2 puan: yüksek risk — sepsis/septik şok yönünden hızlı değerlendirme, laktat, kültür ve antibiyotik zamanlaması; kaynak kontrolü." :
            "<2 puan: düşük risk; ancak qSOFA<2 sepsis dışlamaz, klinik ve laktatla değerlendir. qSOFA tanı koydurmaz." };
      }
    },
    {
      id: "curb65", title: "CURB-65", category: "Solunum / Enfeksiyon",
      terms: ["curb-65", "crb-65"],
      desc: "Toplum kökenli pnömonide 30 günlük mortalite/şiddet tahmini.",
      source: "Lim et al., Thorax 2003; BTS Toplum Kökenli Pnömoni Kılavuzu",
      fields: [
        checkField("conf", "Konfüzyon (yeni oryantasyon bozukluğu)"),
        checkField("urea", "Üre >7 mmol/L (BUN >19 mg/dL)"),
        checkField("rr", "Solunum sayısı ≥30/dk"),
        checkField("bp", "Sistolik <90 veya diyastolik ≤60 mmHg"),
        checkField("age", "Yaş ≥65")
      ],
      compute: function (v) {
        var score = ["conf", "urea", "rr", "bp", "age"].reduce(function (n, k) { return n + (v[k] ? 1 : 0); }, 0);
        var t = score <= 1 ? "Düşük risk (0–1): ayaktan tedavi değerlendirilebilir; komorbidite, oksijen ihtiyacı ve oral alımı dikkate al." :
          score === 2 ? "Orta risk (2): kısa yatış/servis ve yakın izlem düşün." : "Yüksek risk (3–5): yatış; ağır pnömoni/YB değerlendirmesi. Oksijen, antibiyotik ve sepsis yönetimi geciktirilmez.";
        return { value: score, unit: "/5", display: "CURB-65 " + score, tone: score >= 3 ? "danger" : (score === 2 ? "warn" : "ok"), text: t };
      }
    },
    {
      id: "news2", title: "NEWS2", category: "Erken Uyarı / Vital",
      terms: ["news2"],
      desc: "Hastane içi akut bozulmayı erken saptayan yaşamsal bulgu skoru.",
      source: "Royal College of Physicians, NEWS2 (2017); NICE erken uyarı rehberi",
      fields: [
        numberField("rr", "Solunum sayısı (/dk)", { min: 0, max: 80, step: 1 }),
        numberField("spo2", "SpO₂ (%)", { min: 40, max: 100, step: 1 }),
        selectField("scale", "SpO₂ ölçeği", [[1, "Ölçek 1 — hedef %94–98"], [2, "Ölçek 2 — hiperkapnik hedef %88–92"]]),
        checkField("o2", "Ek oksijen alıyor"),
        numberField("sbp", "Sistolik KB (mmHg)", { min: 30, max: 300, step: 1 }),
        numberField("hr", "Nabız (/dk)", { min: 20, max: 250, step: 1 }),
        selectField("conscious", "Bilinç", [["alert", "Uyanık (Alert)"], ["cvpu", "Yeni konfüzyon / CVPU"]]),
        numberField("temp", "Vücut sıcaklığı (°C)", { min: 25, max: 45, step: 0.1 })
      ],
      compute: function (v) {
        if (!has(v.rr) || !has(v.spo2) || !has(v.scale) || !has(v.sbp) || !has(v.hr) || !v.conscious || !has(v.temp)) return null;
        var rr = num(v.rr), spo2 = num(v.spo2), sbp = num(v.sbp), hr = num(v.hr), temp = num(v.temp);
        var s = {}, any3 = false;
        s.rr = rr <= 8 ? 3 : rr <= 11 ? 1 : rr <= 20 ? 0 : rr <= 24 ? 2 : 3;
        if (Number(v.scale) === 2) {
          s.spo2 = spo2 <= 83 ? 3 : spo2 <= 85 ? 2 : spo2 <= 87 ? 1 : spo2 <= 92 ? 0 : spo2 <= 94 ? 1 : spo2 <= 96 ? 2 : 3;
        } else {
          s.spo2 = spo2 <= 91 ? 3 : spo2 <= 93 ? 2 : spo2 <= 95 ? 1 : 0;
        }
        s.o2 = v.o2 ? 2 : 0;
        s.sbp = sbp <= 90 ? 3 : sbp <= 100 ? 2 : sbp <= 110 ? 1 : sbp <= 219 ? 0 : 3;
        s.hr = hr <= 40 ? 3 : hr <= 50 ? 1 : hr <= 90 ? 0 : hr <= 110 ? 1 : hr <= 130 ? 2 : 3;
        s.conscious = v.conscious === "cvpu" ? 3 : 0;
        s.temp = temp <= 35.0 ? 3 : temp <= 36.0 ? 1 : temp <= 38.0 ? 0 : temp <= 39.0 ? 1 : 2;
        var total = 0;
        for (var k in s) { total += s[k]; if (s[k] === 3) any3 = true; }
        var tone = total >= 7 ? "danger" : (total >= 5 || any3) ? "warn" : "ok";
        var response = total >= 7 ? "Yüksek puan (≥7): acil uzman/ekip değerlendirmesi, genellikle yoğun bakım/kritik bakım." :
          total >= 5 ? "Orta puan (5–6): acil değerlendirme; genellikle hastane içi acil müdahale ekibi ve sık izlem." :
            (any3 ? "Tek parametre 3 puan içeriyor: yaşamsal risk değerlendirmesi ve hekim muayenesi gerekir." : "Düşük puan; klinik duruma göre rutin/alçak eşikli izlem.");
        return { value: total, unit: "/20", display: "NEWS2 " + total, tone: tone,
          text: response + " Alt puanlar: RR " + s.rr + ", SpO₂ " + s.spo2 + ", O₂ " + s.o2 + ", SKB " + s.sbp + ", nabız " + s.hr + ", bilinç " + s.conscious + ", ısı " + s.temp + "." };
      }
    },
    {
      id: "cha2ds2vasc", title: "CHA₂DS₂-VASc", category: "Kardiyoloji",
      terms: ["cha2ds2-vasc"],
      desc: "Non-valvüler atriyal fibrilasyonda tromboembolik inme riski.",
      source: "ESC Atriyal Fibrilasyon Kılavuzu (2024); Lip et al., Chest 2010",
      fields: [
        checkField("chf", "Konjestif kalp yetmezliği / LV disfonksiyonu"),
        checkField("htn", "Hipertansiyon"),
        selectField("age", "Yaş", [["0", "65 yaş altı (0)"], ["1", "65–74 yaş (1)"], ["2", "≥75 yaş (2)"]]),
        checkField("dm", "Diyabetes mellitus"),
        checkField("stroke", "İnme / TIA / sistemik emboli öyküsü (2 puan)"),
        checkField("vasc", "Vasküler hastalık (MI, periferik arter, aort plağı)"),
        checkField("female", "Kadın cinsiyet")
      ],
      compute: function (v) {
        if (!has(v.age)) return null;
        var score = (v.chf ? 1 : 0) + (v.htn ? 1 : 0) + num(v.age) + (v.dm ? 1 : 0) + (v.stroke ? 2 : 0) + (v.vasc ? 1 : 0) + (v.female ? 1 : 0);
        var male = !v.female;
        var high = male ? score >= 2 : score >= 3;
        var moderate = male ? score === 1 : score === 2;
        var tone = high ? "danger" : (moderate ? "warn" : "ok");
        var t = high ? "Erkekte ≥2, kadında ≥3 puan: oral antikoagülasyon endikasyonu belirgindir (HAS-BLED ile kanama riski değerlendirilir)." :
          moderate ? "Orta risk: antikoagülasyon bireysel değerlendirilmelidir." : "Düşük risk: antikoagülasyon genellikle önerilmez; risk faktörlerini yeniden değerlendir.";
        return { value: score, unit: "puan", display: "CHA₂DS₂-VASc " + score, tone: tone, text: t + " Kadın cinsiyet tek başına risk puanı sayılmaz." };
      }
    },
    {
      id: "hasbled", title: "HAS-BLED", category: "Kardiyoloji",
      terms: ["has-bled"],
      desc: "Antikoagülan tedavide büyük kanama riskini tahmin eder.",
      source: "Pisters et al., Chest 2010; ESC Atriyal Fibrilasyon Kılavuzu",
      fields: [
        checkField("htn", "Kontrolsüz hipertansiyon (SKB >160 mmHg)"),
        selectField("renal", "Anormal böbrek/karaciğer fonksiyonu", [["0", "Yok (0)"], ["1", "Bir organ (1)"], ["2", "İki organ (2)"]]),
        checkField("stroke", "İnme öyküsü"),
        checkField("bleed", "Kanama öyküsü / anemi"),
        checkField("labile", "Labil INR"),
        checkField("elderly", "Yaş >65"),
        selectField("drugs", "İlaç (antiplatelet/NSAID) veya alkol", [["0", "Yok (0)"], ["1", "Biri (1)"], ["2", "İkisi (2)"]])
      ],
      compute: function (v) {
        if (!has(v.renal) || !has(v.drugs)) return null;
        var score = (v.htn ? 1 : 0) + num(v.renal) + (v.stroke ? 1 : 0) + (v.bleed ? 1 : 0) + (v.labile ? 1 : 0) + (v.elderly ? 1 : 0) + num(v.drugs);
        var t = score >= 3 ? "≥3 puan: yüksek kanama riski — antikoagülanı tek başına kesme nedeni değil; değiştirilebilir risk faktörlerini düzelt ve daha sık izle." :
          "Düşük-orta kanama riski; yine de hastanın bireysel riskini ve antikoagülan endikasyonunu birlikte değerlendir.";
        return { value: score, unit: "/9", display: "HAS-BLED " + score, tone: score >= 3 ? "warn" : "ok", text: t };
      }
    },
    {
      id: "wellsdvt", title: "Wells DVT Skoru", category: "Tromboemboli",
      terms: ["wells", "wells dvt"],
      desc: "Derin ven trombozu klinik olasılığı.",
      source: "Wells et al., Lancet 1997 / Ann Intern Med 2003",
      fields: [
        checkField("cancer", "Aktif kanser (tedavi son 6 ay veya palyatif)"),
        checkField("paresis", "Paralizi, parezi veya son 4 hafta alçı"),
        checkField("bed", "Son 4 hafta >3 gün yatak istirahati / majör cerrahi"),
        checkField("tender", "Derin ven trasesinde lokalize hassasiyet"),
        checkField("swell", "Tüm bacakta şişlik"),
        checkField("calf", "Baldır çevresi >3 cm fark"),
        checkField("edema", "Tek taraflı pitting ödem"),
        checkField("collat", "Kollateral yüzeyel venler"),
        checkField("prev", "Önceki DVT öyküsü"),
        checkField("alt", "Alternatif tanı DVT'den en az kendi olasılığında (−2 puan)")
      ],
      compute: function (v) {
        var pos = ["cancer", "paresis", "bed", "tender", "swell", "calf", "edema", "collat", "prev"].reduce(function (n, k) { return n + (v[k] ? 1 : 0); }, 0);
        var score = pos - (v.alt ? 2 : 0);
        var risk = score <= 0 ? "Düşük olasılık" : score <= 2 ? "Orta olasılık" : "Yüksek olasılık";
        var text = risk + " (" + score + " puan). Düşük/orta olasılıkta D-dimer ile dışlama; yüksek olasılıkta kompresyon US. Yüksek olasılıkta normal US tek başına DVT'yi dışlamaz.";
        return { value: score, unit: "puan", display: "Wells DVT " + score, tone: score >= 3 ? "danger" : (score >= 1 ? "warn" : "ok"), text: text };
      }
    },
    {
      id: "wellspe", title: "Wells PE Skoru", category: "Tromboemboli",
      terms: ["wells pe"],
      desc: "Pulmoner emboli klinik olasılığı (iki kategorili).",
      source: "Wells et al., Thromb Haemost 2000",
      fields: [
        checkField("dvt", "DVT klinik belirtileri (3 puan)"),
        checkField("likely", "PE en olası tanı (veya eşit olasılıkta) (3 puan)"),
        checkField("hr", "Nabız >100/dk (1,5 puan)"),
        checkField("immob", "Son 4 hafta immobilizasyon/cerrahi (1,5 puan)"),
        checkField("prev", "Önceki DVT/PE öyküsü (1,5 puan)"),
        checkField("hemo", "Hemoptizi (1 puan)"),
        checkField("cancer", "Aktif kanser (1 puan)")
      ],
      compute: function (v) {
        var score = (v.dvt ? 3 : 0) + (v.likely ? 3 : 0) + (v.hr ? 1.5 : 0) + (v.immob ? 1.5 : 0) + (v.prev ? 1.5 : 0) + (v.hemo ? 1 : 0) + (v.cancer ? 1 : 0);
        var likely = score > 4;
        return { value: score, unit: "puan", display: "Wells PE " + fmt(score, 1), tone: likely ? "danger" : "ok",
          text: likely ? ">4 puan: PE olası — görüntüleme (BT anjiyografi / VQ) ve klinik değerlendirme." : "≤4 puan: PE olası değil — düşük riskte D-dimer/PERC ile dışlama değerlendirilebilir." };
      }
    },
    {
      id: "perc", title: "PERC (PE Dışlama Kriteri)", category: "Tromboemboli",
      terms: ["perc"],
      desc: "Düşük klinik olasılıklı hastada PE'yi dışlamak için 8 kriter.",
      source: "Kline et al., JAMA 2004; ACEP klinik politikası",
      fields: [
        checkField("age", "Yaş <50"),
        checkField("hr", "Nabız <100/dk"),
        checkField("spo2", "SpO₂ ≥%95"),
        checkField("hemo", "Hemoptizi yok"),
        checkField("estrogen", "Östrojen kullanımı yok"),
        checkField("prev", "Önceki DVT/PE öyküsü yok"),
        checkField("edema", "Tek taraflı bacak şişliği yok"),
        checkField("surgery", "Son 4 haftada hastaneye yatış gerektiren cerrahi/travma yok")
      ],
      compute: function (v) {
        var keys = ["age", "hr", "spo2", "hemo", "estrogen", "prev", "edema", "surgery"];
        var count = keys.reduce(function (n, k) { return n + (v[k] ? 1 : 0); }, 0);
        var neg = count === keys.length;
        return { value: count, unit: "/8", display: neg ? "PERC negatif" : "PERC pozitif", tone: neg ? "ok" : "warn",
          text: neg ? "8 kriterin tümü mevcut: düşük klinik olasılıkta PE dışlanabilir (ek tetkik gerekmez)." :
            (8 - count) + " kriter eksik/pozitif; PERC negatif değil. Düşük-orta riskte D-dimer, yüksek riskte görüntüleme değerlendir." };
      }
    },
    {
      id: "alvarado", title: "Alvarado (MANTRELS) Skoru", category: "Cerrahi / Batın",
      terms: ["alvarado"],
      desc: "Akut apandisit klinik olasılığı.",
      source: "Alvarado, Ann Emerg Med 1986",
      fields: [
        checkField("migration", "Sağ alt kadrana göç eden ağrı (1)"),
        checkField("anorexia", "İştahsızlık (1)"),
        checkField("nausea", "Bulantı/kusma (1)"),
        checkField("rlq", "Sağ alt kadran hassasiyeti (2)"),
        checkField("rebound", "Rebound hassasiyet (1)"),
        checkField("fever", "Ateş >37,3°C (1)"),
        checkField("wbc", "Lökositoz >10.000/mm³ (2)"),
        checkField("shift", "Sola kayma / nötrofil >%75 (1)")
      ],
      compute: function (v) {
        var score = (v.migration ? 1 : 0) + (v.anorexia ? 1 : 0) + (v.nausea ? 1 : 0) + (v.rlq ? 2 : 0) + (v.rebound ? 1 : 0) + (v.fever ? 1 : 0) + (v.wbc ? 2 : 0) + (v.shift ? 1 : 0);
        var t = score <= 4 ? "0–4: düşük olasılık — alternatif tanıları ara." : score <= 6 ? "5–6: orta olasılık — görüntüleme ve cerrahi konsültasyonu." : score <= 8 ? "7–8: yüksek olasılık — apandisit lehine, cerrahi değerlendirme." : "9–10: çok yüksek olasılık.";
        return { value: score, unit: "/10", display: "Alvarado " + score, tone: score >= 7 ? "danger" : (score >= 5 ? "warn" : "ok"), text: t };
      }
    },
    {
      id: "lrinec", title: "LRINEC", category: "Enfeksiyon / Yumuşak Doku",
      terms: ["lrinec"],
      desc: "Nekrotizan fasiit riskini laboratuvarla destekleyen skor.",
      source: "Wong et al., Crit Care Med 2004",
      fields: [
        numberField("crp", "CRP (mg/L)", { min: 0, max: 500, step: 1 }),
        numberField("wbc", "Lökosit (×10³/µL)", { min: 0, max: 100, step: 0.1 }),
        numberField("hb", "Hemoglobin (g/dL)", { min: 3, max: 20, step: 0.1 }),
        numberField("na", "Sodyum (mEq/L)", { min: 100, max: 160, step: 1 }),
        numberField("cr", "Kreatinin (mg/dL)", { min: 0.1, max: 15, step: 0.1 }),
        numberField("glu", "Glukoz (mmol/L)", { min: 1, max: 50, step: 0.1 })
      ],
      compute: function (v) {
        if (!has(v.crp) || !has(v.wbc) || !has(v.hb) || !has(v.na) || !has(v.cr) || !has(v.glu)) return null;
        var crp = num(v.crp), wbc = num(v.wbc), hb = num(v.hb), na = num(v.na), cr = num(v.cr), glu = num(v.glu);
        var score = 0;
        score += crp < 150 ? 0 : 4;
        score += wbc < 15 ? 0 : wbc <= 25 ? 1 : 2;
        score += hb > 13.5 ? 0 : hb >= 11 ? 1 : 2;
        score += na >= 135 ? 0 : 2;
        score += cr <= 1.4 ? 0 : 2;
        score += glu <= 10 ? 0 : 1;
        var t = score <= 5 ? "≤5: düşük risk — klinik şüphe varsa yine de cerrahi değerlendirme." : score <= 7 ? "6–7: orta risk — nekrotizan fasiit açısından yüksek dikkat, cerrahi konsültasyonu." : "≥8: yüksek risk — acil cerrahi değerlendirme, geniş debridman ve antibiyotik.";
        return { value: score, unit: "/13", display: "LRINEC " + score, tone: score >= 8 ? "danger" : (score >= 6 ? "warn" : "ok"),
          text: t + " LRINEC düşük olsa bile erken nekrotizan fasiit dışlanmaz; klinik (orantısız ağrı, krepitasyon, toksisite) önceliklidir." };
      }
    },
    {
      id: "bisap", title: "BISAP", category: "Cerrahi / Batın",
      terms: ["bisap"],
      desc: "Akut pankreatitte erken mortalite riski.",
      source: "Wu et al., Gut 2008",
      fields: [
        checkField("bun", "BUN >25 mg/dL"),
        checkField("mental", "Bilinç bozukluğu"),
        checkField("sirs", "SIRS kriteri ≥2"),
        checkField("age", "Yaş >60"),
        checkField("effusion", "Görüntülemede plevral efüzyon")
      ],
      compute: function (v) {
        var score = ["bun", "mental", "sirs", "age", "effusion"].reduce(function (n, k) { return n + (v[k] ? 1 : 0); }, 0);
        return { value: score, unit: "/5", display: "BISAP " + score, tone: score >= 3 ? "danger" : (score >= 2 ? "warn" : "ok"),
          text: score >= 3 ? "≥3: yüksek risk — ağır pankreatit, yakın izlem/YB değerlendirmesi." : "0–2: düşük risk; yine de klinik kötüleşme ve sıvı yanıtı izlenir." };
      }
    },
    {
      id: "childpugh", title: "Child-Pugh", category: "Karaciğer / GİS",
      terms: ["child-pugh"],
      desc: "Sirozda karaciğer fonksiyonunu sınıflar.",
      source: "Child & Turcotte 1964; Pugh et al., Br J Surg 1973",
      fields: [
        selectField("bili", "Bilirubin", [["1", "<2 mg/dL (1)"], ["2", "2–3 mg/dL (2)"], ["3", ">3 mg/dL (3)"]]),
        selectField("alb", "Albümin", [["1", ">3,5 g/dL (1)"], ["2", "2,8–3,5 g/dL (2)"], ["3", "<2,8 g/dL (3)"]]),
        selectField("inr", "INR", [["1", "<1,7 (1)"], ["2", "1,7–2,3 (2)"], ["3", ">2,3 (3)"]]),
        selectField("ascites", "Asit", [["1", "Yok (1)"], ["2", "Hafif/orta (2)"], ["3", "Dirençli/belirgin (3)"]]),
        selectField("enceph", "Ensefalopati", [["1", "Yok (1)"], ["2", "Evre 1–2 (2)"], ["3", "Evre 3–4 (3)"]])
      ],
      compute: function (v) {
        if (!has(v.bili) || !has(v.alb) || !has(v.inr) || !has(v.ascites) || !has(v.enceph)) return null;
        var score = num(v.bili) + num(v.alb) + num(v.inr) + num(v.ascites) + num(v.enceph);
        var cls = score <= 6 ? "A (iyi)" : score <= 9 ? "B (orta)" : "C (kötü)";
        return { value: score, unit: "/15", display: "Child-Pugh " + cls, tone: score >= 10 ? "danger" : (score >= 7 ? "warn" : "ok"),
          text: "Toplam " + score + " puan — Evre " + cls + ". Evre B/C'de prognoz daha kötü, dekompanzasyon ve varis kanaması riski artar. Asit ve ensefalopati subjektif değerlendirilir." };
      }
    },
    {
      id: "meldna", title: "MELD-Na", category: "Karaciğer / GİS",
      terms: ["meld"],
      desc: "Son dönem karaciğer hastalığında 90 günlük mortalite ve nakil önceliği tahmini.",
      source: "UNOS/OPTN MELD-Na formülü (Kim et al., Hepatology 2008; OPTN politikası)",
      fields: [
        numberField("bili", "Bilirubin (mg/dL)", { min: 0.1, max: 60, step: 0.1 }),
        numberField("inr", "INR", { min: 0.5, max: 20, step: 0.1 }),
        numberField("cr", "Kreatinin (mg/dL)", { min: 0.1, max: 15, step: 0.1 }),
        numberField("na", "Sodyum (mEq/L)", { min: 100, max: 160, step: 1 }),
        checkField("dialysis", "Son 7 günde diyaliz (kreatinin 4 kabul edilir)")
      ],
      compute: function (v) {
        if (!has(v.bili) || !has(v.inr) || !has(v.cr) || !has(v.na)) return null;
        var bili = Math.max(1, num(v.bili)), inr = Math.max(1, num(v.inr));
        var cr = v.dialysis ? 4 : Math.min(4, Math.max(1, num(v.cr)));
        var meld = 3.78 * Math.log(bili) + 11.2 * Math.log(inr) + 9.57 * Math.log(cr) + 6.43;
        meld = Math.round(meld);
        var na = Math.min(137, Math.max(125, num(v.na)));
        var meldNa = meld > 11 ? meld + 1.32 * (137 - na) - 0.033 * meld * (137 - na) : meld;
        meldNa = Math.max(6, Math.round(meldNa));
        var tone = meldNa >= 20 ? "danger" : meldNa >= 15 ? "warn" : "ok";
        return { value: meldNa, unit: "puan", display: "MELD-Na " + meldNa, tone: tone,
          text: "MELD " + meld + " → MELD-Na " + meldNa + ". Skor arttıkça 90 günlük mortalite ve nakil önceliği artar; ≥15 yüksek risk olarak değerlendirilir. Sodyum 125–137 aralığına sınırlandı; diyalizde kreatinin 4 alındı." };
      }
    },
    {
      id: "abcd2", title: "ABCD²", category: "Nöroloji",
      terms: ["abcd2"],
      desc: "Geçici iskemik atak sonrası kısa dönem inme riski.",
      source: "Johnston et al., Lancet 2007",
      fields: [
        checkField("age", "Yaş ≥60 (1)"),
        checkField("bp", "Başlangıç KB ≥140/90 (1)"),
        selectField("duration", "Semptom süresi", [["0", "10 dakikadan kısa (0)"], ["1", "10–59 dakika (1)"], ["2", "≥60 dakika (2)"]]),
        checkField("weakness", "Tek taraflı güçsüzlük (2)"),
        checkField("speech", "Güçsüzlük olmadan konuşma bozukluğu (1)"),
        checkField("dm", "Diyabet (1)")
      ],
      compute: function (v) {
        if (!has(v.duration)) return null;
        var score = (v.age ? 1 : 0) + (v.bp ? 1 : 0) + num(v.duration) + (v.weakness ? 2 : 0) + (v.speech ? 1 : 0) + (v.dm ? 1 : 0);
        var t = score <= 3 ? "Düşük risk (0–3)." : score <= 5 ? "Orta risk (4–5): hızlı inme değerlendirmesi ve tetkik." : "Yüksek risk (6–7): acil inme merkezi değerlendirmesi.";
        return { value: score, unit: "/7", display: "ABCD² " + score, tone: score >= 6 ? "danger" : (score >= 4 ? "warn" : "ok"), text: t + " TIA'da karotis görüntüleme, EKG/telemetri, EKO ve antitrombotik kararı geciktirilmez." };
      }
    },
    {
      id: "qtc", title: "QTc Hesaplama", category: "EKG",
      terms: ["qtc", "qt uzamasi", "qt"],
      desc: "QT aralığının kalp hızına göre düzeltilmesi (Bazett ve Fridericia).",
      source: "Bazett 1920; Fridericia 1920; AHA/ACCF/HRS EKG standardizasyonu 2009",
      fields: [
        numberField("qt", "QT aralığı (ms)", { min: 200, max: 800, step: 1 }),
        numberField("hr", "Kalp hızı (/dk)", { min: 20, max: 250, step: 1 })
      ],
      compute: function (v) {
        if (!has(v.qt) || !has(v.hr)) return null;
        var qt = num(v.qt), hr = num(v.hr), rr = 60 / hr;
        var baz = qt / Math.sqrt(rr), fri = qt / Math.cbrt(rr);
        var main = baz;
        var tone = main >= 500 ? "danger" : main >= 450 ? "warn" : "ok";
        var t = main >= 500 ? "QTc ≥500 ms: torsades de pointes riski yüksek — QT uzatan ilaçları kes, elektrolitleri (K, Mg, Ca) düzelt, monitorize et." :
          main >= 450 ? "QTc 450–499 ms: sınırda/uzamış; cinsiyet ve baz EKG ile karşılaştır, QT uzatan ilaçları gözden geçir." :
            "QTc <450 ms: normal aralıkta (erkekte <450, kadında <460 ms sınır kabul edilir).";
        return { value: main, unit: "ms", display: "QTc (Bazett) " + Math.round(baz) + " ms", tone: tone,
          text: t + " Fridericia: " + Math.round(fri) + " ms. RR = " + fmt(rr, 2) + " sn. Bazett taşikardide QT'yi fazla, bradikardide eksik tahmin eder; şüphede Fridericia ve tekrarlayan EKG kullan." };
      }
    },
    {
      id: "parkland", title: "Parkland — Yanık Sıvı Hesabı", category: "Travma / Yanık",
      terms: ["parkland", "parkland formulu", "yanik tbsa", "tbsa"],
      desc: "Yanıkta ilk 24 saatlik kristalloid sıvı ihtiyacının tahmini.",
      source: "ATLS/ABA yanık resüsitasyonu; Parkland formülü (4 mL/kg/%TBSA); idrar hedefi 0,5 mL/kg/saat (çocuk 1–2)",
      fields: [
        numberField("weight", "Hasta ağırlığı (kg)", { min: 1, max: 250, step: 0.1 }),
        numberField("tbsa", "2.–3. derece yanık yüzdesi (%TBSA)", { min: 1, max: 100, step: 0.5 }),
        numberField("elapsed", "Yaralanmadan sonra geçen saat (opsiyonel)", { min: 0, max: 48, step: 0.25, placeholder: "0" })
      ],
      compute: function (v) {
        if (!has(v.weight) || !has(v.tbsa)) return null;
        var wt = num(v.weight), tbsa = num(v.tbsa);
        var total = 4 * wt * tbsa;
        var first = total / 2, second = total / 2;
        var elapsed = has(v.elapsed) ? num(v.elapsed) : 0;
        var remaining = Math.max(0, 8 - elapsed);
        var rate1 = remaining > 0 ? first / remaining : 0;
        var rate2 = second / 16;
        var tone = tbsa >= 20 ? "warn" : "ok";
        var note = elapsed <= 0 ? "İlk 8 saatte yarısı (" + fmt(rate1, 0) + " mL/saat), sonraki 16 saatte diğer yarısı (" + fmt(rate2, 0) + " mL/saat) Ringer laktat ile verilir." :
          remaining > 0 ? "Yaralanmadan " + fmt(elapsed, 1) + " saat geçmiş; ilk 8 saatlik yarı için kalan süre " + fmt(remaining, 2) + " saat → " + fmt(rate1, 0) + " mL/saat. Sonraki 16 saat: " + fmt(rate2, 0) + " mL/saat." :
            "İlk 8 saat tamamlanmış; hesaplanan ilk 8 saatlik yarıyı hızlı kapatmak için bolus verme. Sonraki 16 saatlik idame hızı: " + fmt(rate2, 0) + " mL/saat.";
        return { value: total, unit: "mL", display: "Toplam 24 sa: " + fmt(total, 0) + " mL", tone: tone,
          text: "4 mL × " + fmt(wt, 1) + " kg × %" + fmt(tbsa, 1) + " = " + fmt(total, 0) + " mL/24 sa. " + note + " İdrar hedefi erişkin 0,5 mL/kg/sa, çocuk 1–2 mL/kg/sa. Çocukta ek idame sıvıları ve elektrolitler ayrıca planlanır." };
      }
    },
    {
      id: "crcl", title: "Cockcroft-Gault Kreatinin Klerensi", category: "Nefroloji / İlaç Dozu",
      terms: [],
      desc: "Böbrek fonksiyonu tahmini ve ilaç doz ayarı için kreatinin klerensi.",
      source: "Cockcroft & Gault, Nephron 1976; KDIGO doz ayarı ilkeleri",
      fields: [
        numberField("age", "Yaş (yıl)", { min: 18, max: 110, step: 1 }),
        numberField("weight", "Kilo (kg)", { min: 20, max: 250, step: 0.1 }),
        numberField("cr", "Serum kreatinin (mg/dL)", { min: 0.2, max: 15, step: 0.1 }),
        selectField("sex", "Cinsiyet", [["male", "Erkek"], ["female", "Kadın"]])
      ],
      compute: function (v) {
        if (!has(v.age) || !has(v.weight) || !has(v.cr) || !v.sex) return null;
        var crcl = (140 - num(v.age)) * num(v.weight) / (72 * num(v.cr)) * (v.sex === "female" ? 0.85 : 1);
        var stage = crcl >= 90 ? "Normal" : crcl >= 60 ? "Hafif azalma" : crcl >= 30 ? "Orta azalma" : crcl >= 15 ? "Ağır azalma" : "Böbrek yetmezliği";
        return { value: crcl, unit: "mL/dk", display: "CrCl " + fmt(crcl, 0) + " mL/dk", tone: crcl < 30 ? "danger" : (crcl < 60 ? "warn" : "ok"),
          text: "≈" + fmt(crcl, 0) + " mL/dk (" + stage + "). Cockcroft-Gault genellikle ilaç dozu ayarında kullanılır; akut kreatinin değişiminde ve anüri/oligüride tek başına yetersizdir. Kadınlarda ×0,85 uygulandı; obezitede ideal vücut ağırlığı düşünülebilir." };
      }
    },
    {
      id: "aniongap", title: "Anyon Açığı", category: "Metabolik / Acil Lab",
      terms: ["anyon acigi"],
      desc: "Yüksek anyon açıklı metabolik asidozun ayırt edilmesi.",
      source: "Klinik asit-baz değerlendirmesi; Figge et al. albumin düzeltmesi",
      fields: [
        numberField("na", "Sodyum (mEq/L)", { min: 90, max: 190, step: 1 }),
        numberField("cl", "Klor (mEq/L)", { min: 50, max: 140, step: 1 }),
        numberField("hco3", "Bikarbonat (mEq/L)", { min: 1, max: 50, step: 1 }),
        numberField("alb", "Albümin (g/dL) (opsiyonel)", { min: 0.5, max: 7, step: 0.1, placeholder: "4,0" })
      ],
      compute: function (v) {
        if (!has(v.na) || !has(v.cl) || !has(v.hco3)) return null;
        var raw = num(v.na) - num(v.cl) - num(v.hco3);
        var corr = raw;
        var hasAlb = has(v.alb);
        if (hasAlb) corr = raw + 2.5 * (4 - num(v.alb));
        var high = corr > 12;
        var t = high ? "Yüksek anyon açığı (>12): laktat, keton, üremi, toksik alkol/ilaç (metanol, etilen glikol, salisilat) ara." :
          "Anyon açığı 8–12 aralığında (normal): HCO3 kaybı (ishal, renal tübüler asidoz, asetazolamid) veya dilüsyonel asidoz düşün.";
        return { value: corr, unit: "mEq/L", display: "Anyon açığı " + fmt(corr, 1), tone: corr > 16 ? "danger" : (high ? "warn" : "ok"),
          text: t + (hasAlb ? " Albümin düzeltmeli (" + fmt(corr, 1) + "; ham " + fmt(raw, 1) + ")." : " Albümin girilmedi; hipoalbüminemide düzeltme yapılmalıdır.") };
      }
    },
    {
      id: "osmgap", title: "Serum Osmolalitesi ve Osmol Açığı", category: "Metabolik / Acil Lab",
      terms: ["osmolar acik"],
      desc: "Ölçülen ve hesaplanan serum osmolalitesi arasındaki fark.",
      source: "Standart osmolalite formülü: 2×Na + glukoz/18 + BUN/2,8 (+ etanol/3,7); osmol açığı <10 normal",
      fields: [
        numberField("na", "Sodyum (mEq/L)", { min: 90, max: 190, step: 1 }),
        numberField("glu", "Glukoz (mg/dL)", { min: 20, max: 2000, step: 1 }),
        numberField("bun", "BUN (mg/dL)", { min: 2, max: 300, step: 0.1 }),
        numberField("etoh", "Etanol (mg/dL) (opsiyonel)", { min: 0, max: 700, step: 1 }),
        numberField("meas", "Ölçülen osmolalite (mOsm/kg) (opsiyonel)", { min: 100, max: 500, step: 1 })
      ],
      compute: function (v) {
        if (!has(v.na) || !has(v.glu) || !has(v.bun)) return null;
        var calc = 2 * num(v.na) + num(v.glu) / 18 + num(v.bun) / 2.8 + (has(v.etoh) ? num(v.etoh) / 3.7 : 0);
        var gap = has(v.meas) ? num(v.meas) - calc : null;
        var highGap = gap != null && gap > 10;
        var t = highGap ? "Osmol açığı >10: etilen glikol, metanol, izopropanol veya mannitol gibi ek osmol aktif madde ara." :
          gap != null ? "Osmol açığı <10: hesaplanan ve ölçülen osmolalite uyumlu." : "Ölçülen osmolalite girilmedi; osmol açığı için ölçüm ekle.";
        return { value: calc, unit: "mOsm/kg", display: "Hesaplanan " + fmt(calc, 0) + " mOsm/kg" + (gap != null ? " · Açık " + fmt(gap, 0) : ""), tone: highGap ? "danger" : "info",
          text: t + " Hesaplamada 2×Na + glukoz/18 + BUN/2,8" + (has(v.etoh) ? " + etanol/3,7" : "") + "." };
      }
    },
    {
      id: "correctedna", title: "Hiperglisemide Düzeltilmiş Sodyum", category: "Metabolik / Acil Lab",
      terms: ["hiponatremi", "hipernatremi"],
      desc: "Yüksek glukoz varlığında sodyumun yaklaşık düzeltilmesi.",
      source: "Katz, J Clin Invest 1973; sodyum düzeltme formülü (1,6 mEq/L per 100 mg/dL glukoz)",
      fields: [
        numberField("na", "Ölçülen sodyum (mEq/L)", { min: 90, max: 190, step: 1 }),
        numberField("glu", "Glukoz (mg/dL)", { min: 60, max: 2000, step: 1 })
      ],
      compute: function (v) {
        if (!has(v.na) || !has(v.glu)) return null;
        var corr = num(v.na) + 1.6 * (num(v.glu) - 100) / 100;
        var t = corr < 135 ? "Düzeltilmiş sodyum düşük: gerçek hiponatremi olabilir; hiperglisemi düzeltildikçe sodyumun yükseleceğini unutma." :
          corr > 145 ? "Düzeltilmiş sodyum yüksek: gerçek hipernatremi olabilir; serbest su açığını değerlendir." : "Düzeltilmiş sodyum normal aralıkta.";
        return { value: corr, unit: "mEq/L", display: "Düzeltilmiş Na " + fmt(corr, 1), tone: corr < 125 ? "danger" : (corr < 135 || corr > 145 ? "warn" : "ok"),
          text: t + " Formül: Na + 1,6 × (glukoz − 100)/100. Glukoz >400 mg/dL'de katsayı tartışmalıdır; klinik ve ozmolalite ile birlikte değerlendir." };
      }
    },
    {
      id: "centor", title: "Centor / McIsaac (Farenjit)", category: "Enfeksiyon",
      terms: ["centor"],
      desc: "Streptokok farenjiti olasılığı ve antibiyotik kararına yardımcı skor.",
      source: "Centor et al., Med Decis Making 1981; McIsaac et al., CMAJ 1998",
      fields: [
        checkField("fever", "Ateş >38°C"),
        checkField("cough", "Öksürük yok"),
        checkField("nodes", "Hassas anterior servikal lenfadenopati"),
        checkField("exudate", "Tonsil hipertrofisi/eksüda"),
        selectField("age", "Yaş", [["1", "3–14 yaş (+1)"], ["0", "15–44 yaş (0)"], ["-1", "≥45 yaş (−1)"]])
      ],
      compute: function (v) {
        if (!has(v.age)) return null;
        var score = (v.fever ? 1 : 0) + (v.cough ? 1 : 0) + (v.nodes ? 1 : 0) + (v.exudate ? 1 : 0) + num(v.age);
        var t = score <= 0 ? "Düşük olasılık: antibiyotik genellikle önerilmez, semptomatik tedavi." : score <= 2 ? "Orta olasılık: hızlı antijen/PCR testi düşün; test yoksa klinik izlem." : "Yüksek olasılık: hızlı test veya antibiyotik değerlendirmesi; penisilin alerjisi ve komplikasyonları göz önünde bulundur.";
        return { value: score, unit: "puan", display: "Centor/McIsaac " + score, tone: score >= 3 ? "warn" : "ok", text: t };
      }
    }
  ];

  var CALC_BY_ID = {};
  var CALC_FOR_TERM = {};
  CALCULATORS.forEach(function (c) {
    CALC_BY_ID[c.id] = c;
    (c.terms || []).forEach(function (t) { CALC_FOR_TERM[t] = c.id; });
  });

  // ------------------------------------------------------------------ render yardımcıları
  var UID = 0;
  function fieldHtml(f, uid) {
    var id = uid + "-" + f.name;
    var h = "";
    if (f.type === "checkbox") {
      return '<label class="cf cf-check" for="' + id + '"><input type="checkbox" id="' + id + '" data-field="' + f.name + '"><span>' + esc(f.label) + "</span></label>";
    }
    h += '<label class="cf" for="' + id + '"><span class="cf-label">' + esc(f.label) + "</span>";
    if (f.type === "select") {
      h += '<select id="' + id + '" data-field="' + f.name + '"><option value="">Seçiniz…</option>';
      (f.options || []).forEach(function (o) { h += '<option value="' + esc(o[0]) + '">' + esc(o[1]) + "</option>"; });
      h += "</select>";
    } else if (f.type === "number") {
      h += '<span class="cf-num"><input type="number" id="' + id + '" data-field="' + f.name + '" inputmode="decimal"';
      if (f.min != null) h += ' min="' + f.min + '"';
      if (f.max != null) h += ' max="' + f.max + '"';
      if (f.step != null) h += ' step="' + f.step + '"';
      if (f.placeholder) h += ' placeholder="' + esc(f.placeholder) + '"';
      h += ">" + (f.unit ? '<span class="cf-unit">' + esc(f.unit) + "</span>" : "") + "</span>";
    }
    if (f.hint) h += '<small class="cf-hint">' + esc(f.hint) + "</small>";
    h += "</label>";
    return h;
  }

  function readValues(root, fields) {
    var vals = {};
    fields.forEach(function (f) {
      var el = root.querySelector('[data-field="' + f.name + '"]');
      if (!el) { vals[f.name] = f.type === "checkbox" ? false : ""; return; }
      if (f.type === "checkbox") vals[f.name] = !!el.checked;
      else vals[f.name] = el.value;
    });
    return vals;
  }

  function mountCalc(container, calc, opts) {
    opts = opts || {};
    if (!container || !calc) return;
    var uid = "calc" + (++UID);
    container.innerHTML =
      '<div class="calc-fields">' + calc.fields.map(function (f) { return fieldHtml(f, uid); }).join("") + "</div>" +
      '<div class="calc-out" hidden aria-live="polite"></div>' +
      '<div class="calc-src"><strong>Kaynak:</strong> ' + esc(calc.source) + "</div>";
    var out = container.querySelector(".calc-out");
    function update() {
      var vals = readValues(container, calc.fields);
      var res = null;
      try { res = calc.compute(vals); } catch (e) { console.error(e); }
      if (!res) { out.hidden = true; return; }
      out.hidden = false;
      out.className = "calc-out tone-" + (res.tone || "info");
      var text = calc.title + ": " + (res.display || res.value) + " — " + (res.text || "");
      out.innerHTML =
        '<div class="calc-result-head"><span class="calc-res-val">' + esc(res.display || (fmt(res.value) + " " + (res.unit || ""))) + "</span>" +
        '<button type="button" class="calc-copy" title="Sonucu kopyala">Kopyala</button></div>' +
        '<p class="calc-text">' + esc(res.text || "") + "</p>";
      var btn = out.querySelector(".calc-copy");
      if (btn) btn.addEventListener("click", function () {
        var done = function () { btn.textContent = "Kopyalandı"; setTimeout(function () { btn.textContent = "Kopyala"; }, 1400); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, done);
        else { try { var ta = document.createElement("textarea"); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); } catch (e) {} done(); }
      });
    }
    container.addEventListener("input", update);
    container.addEventListener("change", update);
    update();
  }

  function initCalcPage() {
    var grid = document.getElementById("calcGrid");
    if (!grid) return;
    var search = document.getElementById("calcSearch");
    var catWrap = document.getElementById("calcCats");
    var count = document.getElementById("calcCount");
    var cards = [];
    var cats = [];
    CALCULATORS.forEach(function (c) { if (cats.indexOf(c.category) === -1) cats.push(c.category); });
    var currentCat = "";
    if (catWrap) {
      catWrap.innerHTML = '<button type="button" class="chip active" data-cat="">Tümü</button>' +
        cats.map(function (c) { return '<button type="button" class="chip" data-cat="' + esc(c) + '">' + esc(c) + "</button>"; }).join("");
      catWrap.addEventListener("click", function (e) {
        var b = e.target.closest("button[data-cat]"); if (!b) return;
        currentCat = b.getAttribute("data-cat");
        Array.prototype.forEach.call(catWrap.querySelectorAll(".chip"), function (x) { x.classList.toggle("active", x === b); });
        applyFilter();
      });
    }
    CALCULATORS.forEach(function (c) {
      var card = document.createElement("section");
      card.className = "calc-card";
      card.id = "calc-" + c.id;
      card.innerHTML = '<div class="calc-card-head"><span class="calc-cat">' + esc(c.category) + '</span><h2>' + esc(c.title) + '</h2><p>' + esc(c.desc) + '</p></div><div class="calc-mount"></div>';
      grid.appendChild(card);
      mountCalc(card.querySelector(".calc-mount"), c);
      cards.push({ calc: c, el: card });
    });
    function applyFilter() {
      var q = (search && search.value ? search.value : "").trim().toLocaleLowerCase("tr");
      var shown = 0;
      cards.forEach(function (x) {
        var c = x.calc;
        var hay = (c.title + " " + c.category + " " + c.desc + " " + (c.terms || []).join(" ")).toLocaleLowerCase("tr");
        var ok = (!q || hay.indexOf(q) !== -1) && (!currentCat || c.category === currentCat);
        x.el.hidden = !ok;
        if (ok) shown++;
      });
      if (count) count.textContent = shown + " hesaplayıcı";
    }
    if (search) search.addEventListener("input", applyFilter);
    applyFilter();
    if (location.hash && /^#calc-/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 50);
    }
  }

  function mountAll(root) {
    if (!root) return;
    Array.prototype.forEach.call(root.querySelectorAll("[data-calc-embed]"), function (el) {
      if (el.getAttribute("data-mounted") === "1") return;
      var c = CALC_BY_ID[el.getAttribute("data-calc-embed")];
      if (!c) return;
      el.setAttribute("data-mounted", "1");
      mountCalc(el, c, { compact: true });
    });
  }

  // ------------------------------------------------------------------ doz hesaplama
  var DOSE_DRUG_MAP = {
    adrenalin: "adrenalin", epinefrin: "adrenalin", amiodaron: "amiodaron", atropin: "atropin", adenozin: "adenozin",
    nalokson: "nalokson", diazepam: "diazepam", midazolam: "midazolam", lorazepam: "lorazepam",
    levetirasetam: "levetirasetam", levetiracetam: "levetirasetam", fosfenitoin: "fosfenitoin", fosphenytoin: "fosfenitoin",
    mgso4: "mgso4", "magnezyum sulfat": "mgso4", "magnezyum sulfat (mgso4)": "mgso4",
    salbutamol: "salbutamol", albuterol: "salbutamol", ipratropium: "ipratropium",
    prednizolon: "prednizolon", deksametazon: "deksametazon", seftriakson: "seftriakson",
    parasetamol: "parasetamol", asetaminofen: "parasetamol", ibuprofen: "ibuprofen", ondansetron: "ondansetron",
    dekstroz: "dextroz30", dextroz: "dextroz30", "dekstroz %30": "dextroz30", "dextroz %30": "dextroz30", "dekstroz %10": "dextroz10", dekstroz10: "dextroz10", glukoz: "dextroz30"
  };
  function foldSimple(s) {
    return String(s || "").toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, function (c) { return ({ ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" }[c] || c); });
  }
  function doseDrugIdForTerm(key) {
    var k = foldSimple(key || "").trim();
    return DOSE_DRUG_MAP[k] || DOSE_DRUG_MAP[k.replace(/\s+/g, " ")] || null;
  }
  function unitToMg(val, unit) {
    if (unit === "mg") return val;
    if (unit === "mcg") return val / 1000;
    if (unit === "g") return val * 1000;
    return null;
  }
  function formatDose(value, unit) {
    var d = unit === "mg" && value < 1 ? 2 : (unit === "g" || unit === "mgPE" ? 2 : 1);
    return fmt(value, d) + " " + unit;
  }
  function computeOneDose(def, dose, weight, form) {
    if (!dose) return "";
    var val, capped = false, floored = false;
    if (dose.mode === "fixed") {
      val = dose.value;
    } else {
      if (!weight || !isFinite(weight)) return "Kilo girilince hesaplanır";
      val = dose.value * weight;
      if (dose.max != null && val > dose.max) { val = dose.max; capped = true; }
      if (dose.min != null && val < dose.min) { val = dose.min; floored = true; }
    }
    var s = formatDose(val, dose.unit);
    var mg = unitToMg(val, dose.unit);
    if (form && form.mgPerMl && mg != null) {
      var ml = mg / form.mgPerMl;
      s += " · ≈ " + fmt(ml, ml < 1 ? 2 : 1) + " mL (" + form.label + ")";
    }
    if (capped) s += " · maksimuma sınırlandı";
    if (floored) s += " · minimum doz uygulandı";
    return s;
  }

  function initDosePage() {
    var app = document.getElementById("doseApp");
    var info = window.ACIL_DOSES;
    if (!app || !info || !info.drugs) return;
    var searchWrap = document.createElement("div");
    searchWrap.className = "dose-toolbar";
    searchWrap.innerHTML = '<label class="dose-weight"><span>Hasta kilosu (kg)</span><input type="number" id="doseWeight" min="1" max="250" step="0.1" inputmode="decimal" placeholder="ör. 70 veya 12"></label>' +
      '<label class="dose-search"><span>Ara</span><input type="search" id="doseSearch" placeholder="İlaç veya endikasyon ara…" autocomplete="off"></label>' +
      '<span class="dose-count" id="doseCount"></span>';
    app.parentNode.insertBefore(searchWrap, app);
    var weightEl = searchWrap.querySelector("#doseWeight");
    var searchEl = searchWrap.querySelector("#doseSearch");
    var cardsWrap = app;
    var cards = [];
    info.drugs.forEach(function (drug) {
      var card = document.createElement("section");
      card.className = "dose-card";
      card.id = "dose-" + drug.id;
      var forms = drug.forms || [];
      var formOptions = forms.map(function (f, i) { return '<option value="' + i + '">' + esc(f.label) + "</option>"; }).join("");
      var formSelect = forms.length > 1 ? '<label class="dose-form"><span>Form/konsantrasyon</span><select data-form>' + formOptions + "</select></label>" : "";
      var doseHtml = drug.doses.map(function (dose) {
        return '<div class="dose-option" data-dose="' + esc(dose.id) + '">' +
          '<div class="dose-opt-head"><h3>' + esc(dose.label) + '</h3><span class="dose-route">' + esc(dose.route) + "</span></div>" +
          '<div class="dose-rows">' +
            '<div class="dose-pop adult"><span class="dose-pop-label">Yetişkin</span><span class="dose-pop-value" data-out="adult">—</span></div>' +
            '<div class="dose-pop child"><span class="dose-pop-label">Çocuk</span><span class="dose-pop-value" data-out="child">—</span></div>' +
          "</div>" +
          '<p class="dose-freq"><strong>Uygulama/sıklık:</strong> ' + esc(dose.frequency) + "</p>" +
          (dose.note ? '<p class="dose-note">' + esc(dose.note) + "</p>" : "") +
          '<p class="dose-source"><strong>Kaynak:</strong> ' + (dose.sourceIds || []).map(function (sid) {
            var s = info.sources[sid];
            return s ? '<a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + "</a>" : esc(sid);
          }).join(" · ") + "</p>" +
        "</div>";
      }).join("");
      card.innerHTML = '<div class="dose-card-head"><div><span class="dose-group">' + esc(drug.group) + '</span><h2>' + esc(drug.name) + '</h2><p class="dose-aliases">' + esc((drug.aliases || []).join(", ")) + "</p></div>" + formSelect + "</div>" + doseHtml;
      var sf = drug.safety || {};
      var sfRows = [
        ["Kaçın / kontrendikasyon", sf.avoid, "avoid"],
        ["Yan etkiler", sf.side, "side"],
        ["Gebelik / emzirme uyarıları", sf.preg, "preg"],
        ["Çocuk / yaş sınırı uyarıları", sf.child, "child"],
        ["İzlem / etkileşim", sf.monitor, "monitor"]
      ].filter(function (x) { return x[1]; }).map(function (x) {
        return '<p class="dose-safety-row dose-safety-' + x[2] + '"><strong>' + x[0] + ':</strong> ' + esc(x[1]) + "</p>";
      }).join("");
      if (sfRows) {
        card.insertAdjacentHTML("beforeend", '<div class="dose-safety"><h3>Güvenlik: kontrendikasyonlar ve yan etkiler</h3>' + sfRows + (sf.src ? '<p class="dose-safety-src"><strong>Kaynak:</strong> ' + esc(sf.src) + "</p>" : "") + "</div>");
      }
      var pw = document.createElement("div");
      pw.className = "dose-profile-warn";
      pw.hidden = true;
      card.appendChild(pw);
      cardsWrap.appendChild(card);
      cards.push({ drug: drug, el: card, warnEl: pw });
    });
    var refs = document.createElement("section");
    refs.className = "dose-refs";
    refs.innerHTML = "<h2>Kaynaklar</h2><ol>" + Object.keys(info.sources).map(function (id) {
      var s = info.sources[id];
      return '<li><a href="' + esc(s.url) + '" target="_blank" rel="noopener">' + esc(s.title) + "</a></li>";
    }).join("") + "</ol>";
    cardsWrap.appendChild(refs);
    // --- Hasta profili (yaş, gebelik, renal, karaciğer) uyarıları ---
    var dpAge = document.getElementById("dpAge"), dpPreg = document.getElementById("dpPreg"), dpCrcl = document.getElementById("dpCrcl"), dpLiver = document.getElementById("dpLiver"), dpSummary = document.getElementById("dpSummary"), dpAgeNote = document.getElementById("dpAgeNote");
    function pickSentence(text, re) {
      var t = String(text || "").replace(/\s+/g, " ").trim();
      if (!t) return "";
      var parts = t.split(/(?<=[.!?])\s+/);
      var hit = parts.filter(function (s) { return re.test(s); });
      if (hit.length) return hit.slice(0, 2).join(" ").slice(0, 260);
      return t.slice(0, 220) + (t.length > 220 ? "…" : "");
    }
    function profileWarnings(drug) {
      var out = [], sf = drug.safety || {};
      var age = parseFloat(String(dpAge && dpAge.value || "").replace(",", "."));
      var preg = dpPreg ? dpPreg.value : "";
      var crcl = parseFloat(String(dpCrcl && dpCrcl.value || "").replace(",", "."));
      var liver = dpLiver ? dpLiver.value : "";
      if (isFinite(age) && age >= 0 && age < 18 && sf.child) out.push("Çocuk yaş (" + age + "): " + sf.child);
      if (isFinite(age) && age >= 0 && age < 0.08 && sf.child) out.push("Yenidoğan dönemi: doz ve izlem için yenidoğan verileri ve uzman görüşü gerekir.");
      if (preg && sf.preg) out.push((preg === "emzirme" ? "Emzirme" : "Gebelik (" + preg + ". trimester)") + ": " + sf.preg);
      var renalRe = /renal|CrCl|böbrek|kreatinin|nefro|diyaliz/i;
      if (isFinite(crcl) && crcl > 0 && crcl < 60) {
        var rt = pickSentence((sf.monitor || "") + ". " + (sf.avoid || ""), renalRe);
        if (renalRe.test((sf.monitor || "") + " " + (sf.avoid || ""))) out.push("Böbrek fonksiyonu (CrCl " + crcl + " mL/dk): " + rt);
        else if (crcl < 30) out.push("CrCl <30 mL/dk: renal doz ayarı gerekebilir; ilaç kartındaki kaçın/izlem notunu ve resmi kılavuzu kontrol et.");
      }
      var liverRe = /karaciğer|hepat|Child|portal|siroz/i;
      if (liver) {
        var lt = pickSentence((sf.avoid || "") + ". " + (sf.monitor || ""), liverRe);
        if (liverRe.test((sf.avoid || "") + " " + (sf.monitor || ""))) out.push("Karaciğer yetmezliği (" + (liver === "severe" ? "ciddi" : "hafif") + "): " + lt);
        else if (sf.avoid) out.push("Karaciğer yetmezliği: doz/ kontrendikasyon açısından ilaç kartındaki kaçın ve izlem notunu kontrol et.");
      }
      return out;
    }
    function updateProfile() {
      var age = parseFloat(String(dpAge && dpAge.value || "").replace(",", "."));
      var preg = dpPreg ? dpPreg.value : "";
      var crcl = parseFloat(String(dpCrcl && dpCrcl.value || "").replace(",", "."));
      var liver = dpLiver ? dpLiver.value : "";
      if (dpAgeNote) dpAgeNote.textContent = isFinite(age) && age >= 0 && age < 18 ? "Çocuk hasta: çocuk/ kilo başına doz alanlarını kullan." : "";
      var count = 0, active = [];
      cards.forEach(function (item) {
        var ws = profileWarnings(item.drug);
        if (ws.length) {
          count++;
          item.el.classList.add("has-profile-warn");
          item.warnEl.hidden = false;
          item.warnEl.innerHTML = '<h4>🩺 Hasta profili uyarıları</h4><ul>' + ws.map(function (w) { return "<li>" + esc(w) + "</li>"; }).join("") + "</ul>";
        } else {
          item.el.classList.remove("has-profile-warn");
          item.warnEl.hidden = true;
          item.warnEl.innerHTML = "";
        }
      });
      if (dpSummary) {
        var bits = [];
        if (isFinite(age) && age >= 0) bits.push(age < 1 ? Math.round(age * 12) + " ay" : age + " yaş");
        if (preg) bits.push(preg === "emzirme" ? "emzirme" : preg + ". trimester gebe");
        if (isFinite(crcl) && crcl > 0) bits.push("CrCl " + crcl + " mL/dk");
        if (liver) bits.push((liver === "severe" ? "ciddi" : "hafif") + " karaciğer yetmezliği");
        dpSummary.innerHTML = bits.length
          ? "Profil: <strong>" + esc(bits.join(" • ")) + "</strong> — <strong>" + count + "</strong> ilaçta profil uyarısı var (kartlarda işaretli)." + (active.length ? "" : "")
          : "İsteğe bağlı: yaş, gebelik, CrCl veya karaciğer bilgisini girince ilaç kartlarında ilgili uyarılar öne çıkarılır.";
      }
    }
    [dpAge, dpCrcl].forEach(function (el) { if (el) el.addEventListener("input", updateProfile); });
    [dpPreg, dpLiver].forEach(function (el) { if (el) el.addEventListener("change", updateProfile); });
    updateProfile();
    function weightVal() {
      var w = parseFloat((weightEl.value || "").replace(",", "."));
      return (isFinite(w) && w > 0 && w <= 300) ? w : null;
    }
    function updateAll() {
      var w = weightVal();
      cards.forEach(function (item) {
        var formSel = item.el.querySelector("[data-form]");
        var form = (item.drug.forms || [])[formSel ? Number(formSel.value) : 0] || {};
        item.drug.doses.forEach(function (dose) {
          var opt = item.el.querySelector('[data-dose="' + dose.id + '"]');
          if (!opt) return;
          var adultOut = opt.querySelector('[data-out="adult"]');
          var childOut = opt.querySelector('[data-out="child"]');
          adultOut.textContent = dose.adult ? computeOneDose(dose.adult, dose.adult, w, form) : "Bu endikasyon yetişkin için değildir / kaynağa bak";
          childOut.textContent = dose.child ? computeOneDose(dose.child, dose.child, w, form) : "Bu endikasyonda çocuk dozu bu sayfada yok; kaynağa bak";
          adultOut.classList.toggle("is-missing", /Kilo girilince/.test(adultOut.textContent));
          childOut.classList.toggle("is-missing", /Kilo girilince/.test(childOut.textContent));
        });
      });
    }
    function filter() {
      var q = foldSimple((searchEl.value || "").trim());
      var shown = 0;
      cards.forEach(function (item) {
        var hay = foldSimple((item.drug.name + " " + item.drug.group + " " + (item.drug.aliases || []).join(" ") + " " + item.drug.doses.map(function (d) { return d.label + " " + d.route + " " + d.note; }).join(" ")).replace(/<[^>]+>/g, " "));
        var ok = !q || hay.indexOf(q) !== -1;
        item.el.hidden = !ok;
        if (ok) shown++;
      });
      var c = searchWrap.querySelector("#doseCount");
      if (c) c.textContent = shown + " ilaç";
    }
    app.addEventListener("change", function (e) {
      if (e.target && e.target.matches("[data-form]")) updateAll();
    });
    weightEl.addEventListener("input", updateAll);
    searchEl.addEventListener("input", filter);
    updateAll();
    filter();
    if (location.hash && /^#dose-/.test(location.hash)) {
      var target = document.getElementById(location.hash.slice(1));
      if (target) setTimeout(function () { target.scrollIntoView({ block: "start" }); }, 60);
    }
    var refsList = app.querySelector(".dose-refs");
    var top = document.getElementById("doseDisclaimer");
    if (top && info.disclaimer) top.textContent = info.disclaimer;
  }

  function init() {
    initCalcPage();
    initDosePage();
  }

  window.ACIL_CALC = {
    list: CALCULATORS,
    get: function (id) { return CALC_BY_ID[id] || null; },
    forTerm: function (key) { return CALC_FOR_TERM[key] || null; },
    mount: mountCalc,
    mountAll: mountAll,
    doseDrugIdForTerm: doseDrugIdForTerm
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

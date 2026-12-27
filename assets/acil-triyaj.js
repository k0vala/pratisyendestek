/* Acil Hekimliği — serbest metin semptom triyaj sihirbazı (yerel, çevrimdışı) */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  var TOKEN_LABELS = {
    zzdispne: "nefes darlığı", zzsolunumyetmezligi: "solunum yetmezliği", zzhirilti: "hırıltı", zzoksuruk: "öksürük", zzbalgam: "balgam",
    zzkalpyetmezligi: "kalp yetmezliği", zzatak: "atak / alevlenme / kriz", zztasikardi: "taşikardi / çarpıntı", zzbradikardi: "bradikardi",
    zzhipotansiyon: "hipotansiyon / düşük tansiyon", zzhipertansiyon: "hipertansiyon / yüksek tansiyon", zztansiyon: "tansiyon",
    zzhipoglisemi: "hipoglisemi / düşük şeker", zzhiperglisemi: "hiperglisemi / yüksek şeker", zzkanama: "kanama", zzsok: "şok",
    zzates: "ateş", zzkarinagrisi: "karın ağrısı", zzbasagrisi: "baş ağrısı", zzgogusagrisi: "göğüs ağrısı", zzbogazagrisi: "boğaz ağrısı",
    zzbulanti: "bulantı", zzkusma: "kusma", zzishal: "ishal", zzkabizlik: "kabızlık", zzhalsizlik: "halsizlik / yorgunluk",
    zztitreme: "titreme", zzterleme: "terleme", zzsislik: "şişlik / ödem", zzkizariklik: "kızarıklık", zzdokuntu: "döküntü",
    zzkasilma: "kasılma / spazm", zzinme: "inme / felç", zznobet: "nöbet", zzbilinc: "bilinç değişikliği", zzkonfuzyon: "konfüzyon / deliryum",
    zzvertigo: "baş dönmesi", zzsenkop: "bayılma / senkop", zzajitasyon: "ajitasyon", zzenfeksiyon: "enfeksiyon", zzzehirlenme: "zehirlenme", zzgorme: "görme bozukluğu / bulanıklığı", zzopasite: "opasite / infiltrasyon / konsolidasyon", zzral: "ral / krepitan ral", zzcrpyuksek: "CRP yüksekliği / artışı", zzidrarsikligi: "idrara sık çıkma / pollakiyüri",
    zzpnomoni: "pnömoni", zztuberkuloz: "tüberküloz", zzsarilik: "sarılık", zzepistaksis: "burun kanaması", zzhemoptizi: "hemoptizi",
    zzdizuri: "idrar yaparken yanma / dizüri", zzkirik: "kırık", zzcikik: "çıkık", zzyanik: "yanık", zzyara: "yara",
    zzgebelik: "gebelik", zzdogum: "doğum", zzdusuk: "düşük", zzdehidratasyon: "dehidratasyon", zzidraryapamama: "idrar yapamama",
    zzzehirlenme: "zehirlenme", "kalp": "kalp"
  };

  // Sohbet/bağlam dışı kelimeler
  var STOP = {};
  ("hasta hasta hasta kadin erkek kiz bayan bay yas yasinda yaslarinda aylik aylik gunluk gunluk sabah aksam gece gunduz dun bugun suanda simdi cok az biraz siddetli hafif orta var yok ile ve veya ama fakat ancak icin gibi kadar sonra once beri halen hala daha en cok cok cok iyi kotu iyilesme sikayet sikayeti nedeniyle dolayi acile acil servise geldi getirildi basvurdu biliniyor bilinmiyor bilinmeyen o ö şu bu bir iki uc dort bes alti yedi sekiz dokuz on tane kisi bebek cocuk yetiskin hastasi oykusu oykusunde mevcut degil mi mu mudur midir ve/veya çok").split(/\s+/).forEach(function (w) { STOP[w] = true; });

  var util = function () { return window.ACIL_SEARCH_UTIL || null; };
  var INDEX = null;

  function normalize(s) {
    var u = util();
    return u ? u.normalizeText(s) : String(s || "").toLocaleLowerCase("tr");
  }
  function fold(s) {
    var u = util();
    return u ? u.fold(s) : String(s || "").toLocaleLowerCase("tr");
  }

  function buildIndex() {
    if (INDEX) return INDEX;
    var DATA = window.ACIL_DATA;
    if (!DATA) return [];
    var fieldWeights = {
      name: 14, aka: 11, red: 8, klinik: 10, tani: 7, anamnez: 5, fizik: 5, kriter: 3, lab: 1.8,
      ayirici: 1.2, detay: 0.6, lab_yorum: 0.5, tedavi: 0.3, komplikasyon: 0.3, izlem: 0.3,
      hastane: 0.25, ayaktan: 0.2, uygulama: 0.2
    };
    INDEX = DATA.diseases.map(function (d) {
      var fields = {};
      Object.keys(d.fields).forEach(function (k) { fields[k] = normalize(d.fields[k] || ""); });
      var name = normalize(d.name);
      var aka = normalize((d.aka || "") + " " + (d.keywords || ""));
      var red = normalize(d.redflag || "");
      return { d: d, name: name, aka: aka, red: red, fields: fields, weights: fieldWeights,
        full: [name, aka, red].concat(Object.keys(fields).map(function (k) { return fields[k]; })).join(" ") };
    });
    return INDEX;
  }

  function parseVitals(rawText) {
    var f = fold(rawText);
    var v = {};
    function num(x) { return parseFloat(String(x).replace(",", ".")); }
    var m;
    // Kan basıncı
    var bp = f.match(/(?:ta|tansiyon|kb|bp|sistolik\s*\/\s*diastolik|skb\s*\/\s*dkb|arteriyel\s*tansiyon)?\s*[:\-]?\s*(\d{2,3})\s*\/\s*(\d{2,3})/g);
    if (bp && bp.length) {
      for (var i = 0; i < bp.length; i++) {
        var mm = bp[i].match(/(\d{2,3})\s*\/\s*(\d{2,3})/);
        if (mm) {
          var s = parseInt(mm[1], 10), d = parseInt(mm[2], 10);
          if (s >= 45 && s <= 300 && d >= 20 && d <= 180) { v.sbp = s; v.dbp = d; break; }
        }
      }
    }
    if (v.sbp == null && (m = f.match(/(?:sbp|skb|sistolik(?:\s*kb)?|buyuk\s*tansiyon)\s*[:\-]?\s*(\d{2,3})/))) v.sbp = parseInt(m[1], 10);
    if (v.dbp == null && (m = f.match(/(?:dbp|dkb|diyastolik(?:\s*kb)?|kucuk\s*tansiyon)\s*[:\-]?\s*(\d{2,3})/))) v.dbp = parseInt(m[1], 10);
    if ((m = f.match(/(?:spo2|spO2|saturasyon|oksijen\s*saturasyonu|sat|o2\s*sat(?:u)?rasyon)\s*[:\-]?\s*(?:%|yuzde)?\s*(\d{2,3})/))) { var sp = parseInt(m[1], 10); if (sp >= 30 && sp <= 100) v.spo2 = sp; }
    if (v.spo2 == null && (m = f.match(/%\s*(\d{2,3})/))) { var sp2 = parseInt(m[1], 10); if (sp2 >= 50 && sp2 <= 100) v.spo2 = sp2; }
    if ((m = f.match(/(?:nabiz|nabzi|hr|kalp\s*hizi|pulse|kp)\s*[:\-]?\s*(\d{2,3})/))) { var hr = parseInt(m[1], 10); if (hr >= 20 && hr <= 260) v.hr = hr; }
    if ((m = f.match(/(?:solunum(?:\s*sayisi)?|rr|ss)\s*[:\-]?\s*(\d{1,2})/))) { var rr = parseInt(m[1], 10); if (rr >= 5 && rr <= 70) v.rr = rr; }
    if ((m = f.match(/(?:ates|vucut\s*isisi|vucut\s*sicakligi|isi|temp)\s*[:\-]?\s*(\d{2}(?:[.,]\d)?)/))) { var tp = num(m[1]); if (tp >= 30 && tp <= 44) v.temp = tp; }
    if (v.temp == null && (m = f.match(/(\d{2}(?:[.,]\d)?)\s*(?:derece|°\s*c|derece\s*santigrat)/))) { var tp2 = num(m[1]); if (tp2 >= 30 && tp2 <= 44) v.temp = tp2; }
    if ((m = f.match(/(?:gks|gcs|glasgow)\s*[:\-]?\s*(\d{1,2})/))) { var g = parseInt(m[1], 10); if (g >= 3 && g <= 15) v.gks = g; }
    if ((m = f.match(/(?:seker|kan\s*sekeri|glukoz|glu|glucose)\s*[:\-]?\s*(\d{2,4})/))) v.glucose = parseInt(m[1], 10);
    if ((m = f.match(/(?:laktat|lactate|lac)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/))) v.lactate = num(m[1]);
    // Demografi
    if ((m = f.match(/(\d{1,3})\s*(?:yas|yasinda|yaslarinda|y)\b/))) v.age = parseInt(m[1], 10);
    if (v.age == null && (m = f.match(/(\d{1,2})\s*(?:aylik|ay)\b/))) { v.ageMonths = parseInt(m[1], 10); v.age = Math.round(v.ageMonths / 12 * 10) / 10; }
    if (v.age == null && /(yenidogan|yeni dogan)/.test(f)) { v.age = 0; v.neonate = true; }
    if (/\b(?:kadin|kiz|bayan)\b/.test(f) && !/\b(?:erkek)\b/.test(f)) v.sex = "female";
    if (/\b(?:erkek|bay)\b/.test(f)) v.sex = "male";
    if (/(gebe|hamile|gebelik|pregnan)/.test(f)) v.pregnant = true;
    // süre / başlangıç zamanı (ör. "2 gündür", "3 saattir", "1 haftadır")
    var dur = parseDuration(f);
    if (dur) {
      v.durationDays = dur.days;
      v.durationLabel = dur.label;
      if (dur.hours != null) v.durationHours = dur.hours;
    }
    return v;
  }

  function parseDuration(f) {
    var m;
    // Gebelik haftası ve bebek yaşı semptom süresi değildir
    var t = f
      .replace(/\b\d{1,2}\s*(?:haftalik|hafta|aylik|ay|gunluk|gun)\s+(?:gebe|hamile|gebelik)\b/g, " ")
      .replace(/\b\d{1,2}\s*(?:aylik|ay|haftalik|hafta|gunluk|gun)\s+(?:bebek|cocuk|infant|yenidogan)\b/g, " ");
    if ((m = t.match(/(\d{1,3})\s*(?:gun|gundur|gunluk|gunluktur)\b/))) return { days: parseInt(m[1], 10), label: m[1] + " gün" };
    if ((m = t.match(/(\d{1,3})\s*(?:hafta|haftadir|haftalik|haftaliktir)\b/))) return { days: parseInt(m[1], 10) * 7, label: m[1] + " hafta" };
    if ((m = t.match(/(\d{1,3})\s*(?:ay|aydir|aylik|ayliktir)\b/))) return { days: parseInt(m[1], 10) * 30, label: m[1] + " ay" };
    if ((m = t.match(/(\d{1,3})\s*(?:yil|yildir|yillik|yilliktir)\b/))) return { days: parseInt(m[1], 10) * 365, label: m[1] + " yıl" };
    if ((m = t.match(/(\d{1,3})\s*(?:saat|saattir|saatlik|saatlerdir)\b/))) {
      var h = parseInt(m[1], 10);
      return { days: Math.round((h / 24) * 100) / 100, hours: h, label: h + " saat" };
    }
    if ((m = t.match(/(\d{1,3})\s*(?:dakika|dk|dakikadir|dakikalardir)\b/))) {
      var mi = parseInt(m[1], 10);
      return { days: Math.round((mi / 1440) * 1000) / 1000, minutes: mi, label: mi + " dk" };
    }
    if (/\b(?:bugun|dun|dunden|bugunden)\b/.test(t)) return { days: 1, label: "≈1 gün" };
    return null;
  }

  function detectRedFlags(rawText, v) {
    var f = fold(rawText);
    var n = normalize(rawText);
    var flags = [];
    var warnings = [];
    function add(level, title, detail) { flags.push({ level: level, title: title, detail: detail || "" }); }
    var clearMental = /(bilinci?\s+(?:acik|yerinde|normal|korumus)|tam\s+oryante|\boryante\b|\bkoopere\b)/.test(f) &&
      !/(konfu|deliry|letarj|stupor|koma|uykuya|sopor|dezoryante|oryantasyon\s+bozuk|bilinc\w*\s+(?:bozuk|bulan|kapali|kaybi|degisikligi))/.test(f);
    var alteredMental = !clearMental && (/(konfu|deliry|letarj|stupor|koma|uykuya|sopor|dezoryante|oryantasyon\s+bozuk|bilinc\w*\s+(?:bozuk|bulan|kapali|kaybi|degisikligi))/.test(f) || (v.gks != null && v.gks < 15));
    if (alteredMental && (v.gks == null || v.gks >= 13)) warnings.push({ title: "Bilinç değişikliği", detail: "Hipoglisemi, hipoksi, inme, intoksikasyon, sepsis ve metabolik nedenleri dışla; GKS takibi." });
    if (v.sbp != null && v.sbp < 90) add("danger", "Hipotansiyon", "SKB " + v.sbp + " mmHg (<90): şok/hipoperfüzyon yönünden acil değerlendirme.");
    else if (v.sbp != null && v.sbp >= 180) warnings.push({ title: "Yüksek kan basıncı", detail: "SKB " + v.sbp + " mmHg; hedef organ hasarı (nörolojik defisit, göğüs ağrısı, dispne, görme kaybı) araştırılmalı." });
    if (v.dbp != null && v.dbp >= 120) warnings.push({ title: "Diyastolik KB ≥120 mmHg", detail: "Hedef organ hasarı açısından acil değerlendirme gerekir." });
    if (v.spo2 != null && v.spo2 < 90) add("danger", "Hipoksemi", "SpO₂ %" + v.spo2 + " (<%90): oksijen ve hava yolu/solunum değerlendirmesi.");
    if (v.gks != null && v.gks <= 8) add("danger", "Ağır bilinç bozukluğu", "GKS " + v.gks + " (≤8): hava yolu korunamaz; entübasyon/YB değerlendirmesi.");
    else if (v.gks != null && v.gks <= 12) warnings.push({ title: "Bilinç düzeyi azalmış", detail: "GKS " + v.gks + "; hipoglisemi, hipoksi, intoksikasyon, inme ve sepsis araştırılmalı." });
    if (v.hr != null && (v.hr > 130 || v.hr < 40)) add("danger", "Ciddi taşikardi/bradikardi", "Nabız " + v.hr + "/dk: hemodinamik bozulma riski, EKG ve monitorizasyon.");
    else if (v.hr != null && (v.hr > 110 || v.hr < 50)) warnings.push({ title: "Nabız anormalliği", detail: "Nabız " + v.hr + "/dk; EKG ve vital takibi." });
    if (v.rr != null && v.rr >= 30) add("danger", "Ağır takipne", "Solunum sayısı " + v.rr + "/dk (≥30): solunum yetmezliği/sepsis/PE araştırılmalı.");
    else if (v.rr != null && v.rr >= 22) warnings.push({ title: "Takipne", detail: "Solunum sayısı " + v.rr + "/dk; hipoksi ve sepsis açısından değerlendir." });
    if (v.temp != null && v.temp >= 40) warnings.push({ title: "Yüksek ateş", detail: "Vücut sıcaklığı " + v.temp + "°C; sepsis, menenjit ve hipertermi sendromları araştırılmalı." });
    if (v.temp != null && v.temp < 35) warnings.push({ title: "Hipotermi", detail: "Vücut sıcaklığı " + v.temp + "°C; hipotermi ve sepsis değerlendirilmeli." });
    if (v.glucose != null && v.glucose < 54) add("danger", "Hipoglisemi", "Glukoz " + v.glucose + " mg/dL (<54): hemen glukoz replasmanı ve neden araştırması.");
    if (v.lactate != null && v.lactate >= 4) add("danger", "Yüksek laktat", "Laktat " + v.lactate + " mmol/L (≥4): doku hipoperfüzyonu/şok açısından acil değerlendirme.");

    // Semptom kümeleri
    var hasChest = /(gogus agri|gogus sikis|prekordiyal|kalp krizi|chest pain)/.test(f) || /zzgogusagrisi/.test(n);
    var hasDyspnea = /(nefes darl|nefes alam|dispne|solunum sikinti|solunum zorlugu|chest pain|zzdispne)/.test(f) || /zzdispne/.test(n);
    if (hasChest) add("danger", "Göğüs ağrısı", "Akut koroner sendrom, aort diseksiyonu, PE veya perikardit dışlanana kadar acil değerlendirme; hemen 12 derivasyon EKG.");
    if (hasDyspnea && !hasChest) warnings.push({ title: "Nefes darlığı", detail: "SpO₂, solunum işi ve akciğer oskültasyonu; hipoksi varsa kırmızı öncelik." });
    var neuro = /(felc|inme|yuz kayma|yuz kaymasi|kol(da)?\s*gucsuz|bacak(ta)?\s*gucsuz|konusma bozuk|afazi|dizartri|hemiparezi|uyusma|karincalanma)/.test(f) || /zzinme/.test(n);
    if (neuro) add("danger", "Fokal nörolojik bulgu", "Ani fokal defisit: inme protokolü, son iyi olma zamanı, kan şekeri, acil BT ve tromboliz/trombektomi değerlendirmesi.");
    if (/(anafilak|dudak.*sis|dil.*sis|bogaz.*sis|urtiker.*(nefes|tansiyon|bas donme)|alerji.*(hipotansiyon|nefes darlig))/.test(f)) add("danger", "Anafilaksi olasılığı", "Solunum/dolaşım tutulumu varsa adrenalin 0,5 mg IM (çocuk 0,01 mg/kg) gecikmeden; ABCDE.");
    if (/(nobet|havale|status epileptik|kasilma.*(bilinc|uzun)|konvulziyon)/.test(f) || /zznobet/.test(n)) add("danger", "Nöbet", "Aktif nöbet veya ilk nöbet: hava yolu, glukoz, benzodiazepin protokolü; 5 dakikadan uzun sürerse status epileptikus.");
    if (/(hematemez|kanli kusma|melena|hematokezya|kanli ishal|mide kanamasi|vaginal kanama|gebe.*kanama|kanama.*gebe)/.test(f) || (/zzkanama/.test(n) && /(gogus|karin|kafa|gebe|vajin|makattan|kanli)/.test(f))) warnings.push({ title: "Kanama", detail: "Kanama miktarı ve odağı, vital bulgular; gebelikte vajinal kanama acil obstetrik değerlendirme." });
    if (v.pregnant && /(bas agri|gorme|gorne|karin agri|epigastrik|sislik|kanama|nobet)/.test(f)) add("danger", "Gebelikte uyarıcı belirtiler", "Gebelik + baş ağrısı/görme bozukluğu/karın ağrısı/kanama/nöbet: preeklampsi, eklampsi, ablasyon veya ektopik gebelik acil obstetrik değerlendirme.");
    if (/(karin agri|karin sert|defans|rebound)/.test(f) && /(gebe|hamile)/.test(f)) add("danger", "Gebelikte karın ağrısı", "Ektopik gebelik, ablasyon, apandisit gibi nedenler için acil obstetrik/klinik değerlendirme.");
    if (/(intihar|kendine zarar|kendimi oldur|yasamak istemiyorum)/.test(f)) add("danger", "İntihar/kendine zarar riski", "Güvenlik değerlendirmesi, psikiyatri konsültasyonu ve intihar riski protokolü.");
    if (/(solunum durdu|nabiz yok|kardiyak arrest|bilinc yok.*solunum)/.test(f)) add("danger", "Kardiyopulmoner arrest", "Hemen KPR başlat, 112/acil ekip ve defibrilatör; nabız ve solunum değerlendirmesini geciktirme.");
    if (/(alerji|kurdesen|urtiker|dokuntu|kizariklik|anjiyo)/.test(f) && /(nefes|hipotansiyon|bas don|bayil|ses kis|dudak.*sis|dil.*sis|bogaz.*sis)/.test(f)) add("danger", "Anafilaksi/şiddetli alerjik reaksiyon", "Adrenalin IM ve ABCDE; antihistaminik tek başına yeterli değildir.");
    // Aynı başlık tekrarını kaldır
    var seen = {};
    flags = flags.filter(function (x) { if (seen[x.title]) return false; seen[x.title] = 1; return true; });
    return { flags: flags, warnings: warnings };
  }

  function extractTokens(rawText) {
    var n = normalize(rawText).replace(/\b\d{1,3}\s*(?:dk|dakika|dakikadir|dakikalardir|saat|saattir|saatlerdir|saatlik|gun|gundur|gunluk|hafta|haftadir|haftalik|ay|aydir|aylik|yil|yildir|yillik)\b/g, " ");
    var words = n.replace(/[^a-z0-9.\s]/g, " ").split(/\s+/).filter(Boolean);
    var tokens = [];
    var seen = {};
    var ignore = /^(?:\d+(?:[.,]\d+)?|\d+x\d+|[a-z]|ta|tansiyon|kb|sbp|dbp|skb|dkb|spo2|sat|o2|hr|kp|pulse|nabiz|nabzi|rr|ss|solunum|ates|isi|temp|gks|gcs|seker|glukoz|glu|laktat|lac|kg|cm|mmhg|mg|mcg|dl|ml|dk|saat|saattir|sattir|dakika|dakikadir|gun|gundur|hafta|haftadir|haftalik|ay|aydir|yil|yildir|yas|yasinda|aylik|erkek|kadin|bayan|kiz|gebe|hamile|gebelik|hasta|ve|ile|veya|ama|fakat|ancak|yok|var|bir|bu|su|o|icin|gibi|kadar|sonra|once|beri|sure|suresi|suredir|cok|az|hafif|orta|siddetli|acil|servis|acile|geldi|getirildi|basvurdu|bilinc|uyanik|oryante|koopere|acik|normal|stabil|sinirlarda|olculdu|bulundu|iyi|kotu|birkac|yaklasik|baskaca|diger|ayrica|ani|gecirdi|geciriyor|oldu|olmus|yasadigi|uykuya|egilimli|sag|sol|sagda|solda|rontgen|rontgende|grafide|grafisinde|grafisi|bt|crp|tomografi|usg|akciger|alt|zonlarda|ince|temiz|artmis|artar|fizik|farenks|hiperemik|hiperemi|sesleri|ses|lobda|lob|lobunda|kasik|idrara|cikma|sik|sikayet\w*|varmis|varmi|serumla|serum|rahatladi|rahatlama|alanlar|alan|kirginlik|kirgin)$/i;
    words.forEach(function (raw) {
      var w = raw.replace(/^\.+|\.+$/g, "");
      if (w.indexOf("zz") !== 0 && w.length < 3) return;
      if (ignore.test(w)) return;
      if (STOP[w]) return;
      if (w.indexOf("zz") === 0 || /^[a-z][a-z0-9]{1,}$/.test(w)) {
        if (!seen[w]) { seen[w] = 1; tokens.push(w); }
      }
    });
    return tokens;
  }

  function vitalTokens(v) {
    var out = [];
    function add(t) { if (out.indexOf(t) === -1) out.push(t); }
    if (v.sbp != null && v.sbp < 90) add("zzhipotansiyon");
    if (v.sbp != null && (v.sbp >= 180 || (v.pregnant && v.sbp >= 160))) add("zzhipertansiyon");
    if (v.spo2 != null && v.spo2 < 92) add("zzdispne");
    if (v.hr != null && v.hr > 100) add("zztasikardi");
    if (v.hr != null && v.hr < 50) add("zzbradikardi");
    if (v.rr != null && v.rr >= 22) add("zzdispne");
    if (v.temp != null && v.temp >= 38) add("zzates");
    if (v.glucose != null && v.glucose < 70) add("zzhipoglisemi");
    if (v.glucose != null && v.glucose > 250) add("zzhiperglisemi");
    if (v.gks != null && v.gks < 15) add("zzbilinc");
    return out;
  }

  function tokenLabel(t) {
    return TOKEN_LABELS[t] || t.replace(/^zz/, "");
  }

  function analyze(rawText) {
    var v = parseVitals(rawText);
    var flags = detectRedFlags(rawText, v);
    var rawTokens = extractTokens(rawText);
    var f = fold(rawText);
    var clearMental = /(bilinci?\s+(?:acik|yerinde|normal|korumus)|tam\s+oryante|\boryante\b|\bkoopere\b)/.test(f) &&
      !/(konfu|deliry|letarj|stupor|koma|uykuya|sopor|dezoryante|oryantasyon\s+bozuk|bilinc\w*\s+(?:bozuk|bulan|kapali|kaybi|degisiklik))/.test(f);
    var SOFT_QUERY_TOKENS = { zzopasite: 1, zzral: 1, zzcrpyuksek: 1 };
    var rawMain = rawTokens.filter(function (t) { return !(clearMental && t === "zzbilinc"); });
    var mainTokens = rawMain.filter(function (t) { return !SOFT_QUERY_TOKENS[t]; });
    var softTokens = vitalTokens(v).concat(rawMain.filter(function (t) { return !!SOFT_QUERY_TOKENS[t]; })).filter(function (t, i, arr) {
      return mainTokens.indexOf(t) === -1 && arr.indexOf(t) === i;
    });
    // yalnızca vital bulgu / objektif bulgu yazıldıysa (metin belirtisi yoksa) onlar ana belirti sayılır
    if (!mainTokens.length && softTokens.length) { mainTokens = softTokens.slice(); softTokens = []; }
    mainTokens = mainTokens.slice(0, 24);
    var tokens = mainTokens.concat(softTokens).slice(0, 32);
    var idx = buildIndex();
    var results = [];
    if (tokens.length && idx.length) {
      var danger = flags.flags.filter(function (x) { return x.level === "danger"; });
      var dangerContext = danger.length > 0;
      // sıklık etkisini zayıflatan uyarılar: yalnızca instabilite/kanama gibi ciddi uyarılar (nefes darlığı gibi tek başına nonspesifik olanlar hariç)
      var severeWarning = flags.warnings.some(function (x) { return /Kanama|Yüksek kan basıncı|Diyastolik|Bilinç|Takipne|Nabız|Hipotermi/.test(x.title); });
      var alarmContext = dangerContext || severeWarning;
      // IDF: her belirtinin kaç hastalıkta geçtiğine göre nadirlik ağırlığı
      var idf = {};
      tokens.forEach(function (tok) {
        var df = 0;
        idx.forEach(function (rec) { if (rec.full.indexOf(tok) !== -1) df++; });
        idf[tok] = Math.log(1 + idx.length / (df + 1));
      });
      var maxPerToken = 15;
      idx.forEach(function (rec) {
        var matched = [];
        var sum = 0, denom = 0, softSum = 0, softMax = 0;
        var d = rec.d;
        function bestWeight(tok) {
          var w = 0;
          if (rec.name.indexOf(tok) !== -1) w = 15;
          if (rec.aka.indexOf(tok) !== -1 && 12 > w) w = 12;
          if (rec.red.indexOf(tok) !== -1 && 8 > w) w = 8;
          var keys = Object.keys(rec.fields);
          for (var i = 0; i < keys.length; i++) {
            var k = keys[i];
            if (rec.fields[k].indexOf(tok) !== -1) {
              var fw = rec.weights[k] || 0.2;
              if (fw > w) w = fw;
            }
          }
          return w;
        }
        mainTokens.forEach(function (tok) {
          var w = bestWeight(tok);
          denom += maxPerToken * idf[tok];
          if (w > 0) { matched.push(tok); sum += w * idf[tok]; }
        });
        softTokens.forEach(function (tok) {
          var w = bestWeight(tok);
          softMax += maxPerToken * idf[tok];
          if (w > 0) { matched.push(tok); softSum += w * idf[tok]; }
        });
        if (!matched.length) return;
        var score = denom > 0 ? (sum / denom) * 100 : 0;
        // vital bulgu / objektif bulgu uyumu: eksikse ceza yok, eşleşirse katkı verir
        if (softMax > 0) score += (softSum / softMax) * 10;
        // aynı klinik tabloda birlikte geçme bonusu
        var klinikHits = mainTokens.filter(function (t) { return (rec.fields.klinik || "").indexOf(t) !== -1; }).length;
        if (klinikHits >= 2) score += Math.min(8, klinikHits * 2);
        // epidemiyolojik ön olasılık (Türkiye acil başvuru sıklığına göre pratik sıralama):
        // uyarıcı bulgu yoksa sık hastalıklar öne çıkar, nadir hastalıklar güçlü uyumla yükselir.
        // kırmızı bayrak / uyarıcı bulgu varsa sıklık etkisi zayıflatılır; aciliyet ve uyum öncelik kazanır.
        var tier = d.freq != null ? d.freq : 2;
        if (alarmContext) score += tier === 0 ? 5 : tier === 1 ? 3 : tier === 2 ? 0 : -3;
        else score += tier === 0 ? 18 : tier === 1 ? 10 : tier === 2 ? 0 : -40;
        // yaş / cinsiyet / gebelik bağlamı
        var nameFold = fold(d.name);
        var pedDisease = d.cat === "pediatri" || /(cocuk|yenidogan|bebek|sut cocugu|krup|bronsiyolit|atesli nobet|invajinasyon|intususepsiyon|pilor stenozu|pediatrik)/.test(nameFold);
        if (v.age != null && v.age < 18 && pedDisease) score += 6;
        if (v.age != null && v.age >= 18 && pedDisease) { score -= 50; ruleCap = Math.min(ruleCap, 25); }
        if (v.pregnant && d.cat === "kadin_dogum") score += 6;
        if (d.cat === "kadin_dogum" && !v.pregnant && !tokens.some(function (t) { return /^zz(gebelik|dogum|dusuk)$/.test(t); })) score -= 18;
        if (v.sex === "male" && d.cat === "kadin_dogum") score -= 6;
        // triyaj önceliği
        if (d.urgent === "kirmizi") score += 4;
        else if (d.urgent === "sari") score += 1;
        // kırmızı bayrak varken sarı/yeşil ve panik/anksiyete ön tanıları geri plana at
        if (dangerContext) {
          if (d.urgent !== "kirmizi") score -= 8;
          if (/^(Panik Atak|Yaygın Anksiyete|Somatoform|Hiperventilasyon)/i.test(d.name)) score -= 10;
        }
        // ---- klinik uyumluluk kuralları: süre, zorunlu/çekirdek bulgular, tipik olmayan bulgular ----
        var notes = [];
        var ruleCap = 99;
        var tset = {};
        tokens.forEach(function (t) { tset[t] = 1; });
        function has(t) { return !!tset[t]; }
        var durDays = v.durationDays;
        if (d.id === "astim" || d.id === "cocuk_astimi") {
          if (!has("zzdispne") && !has("zzhirilti") && !has("zzgogusagrisi")) {
            score -= 34;
            ruleCap = Math.min(ruleCap, 24);
            notes.push("Astım atağı için hışıltı / nefes darlığı / göğüs sıkışması belirtilmedi (−34)");
          }
          if (has("zzopasite")) {
            score -= 12;
            notes.push("Grafide infiltrat astım atağının tipik bulgusu değil (−12)");
          }
        }
        if (d.id === "koah" && !has("zzdispne") && !has("zzhirilti") && !has("zzbalgam")) {
          score -= 14; notes.push("KOAH alevlenmesi için dispne / hışıltı / balgam artışı yok (−14)");
        }
        if (d.id === "pulmoner_emboli" && !has("zzdispne") && !has("zzgogusagrisi") && !has("zzsenkop") && !has("zzhipotansiyon")) {
          score -= 16; notes.push("Pulmoner emboli için dispne / göğüs ağrısı / senkop / hipotansiyon yok (−16)");
        }
        if ((d.id === "stemi" || d.id === "nstemi" || d.id === "aort_diseksiyonu") && !has("zzgogusagrisi") && !has("zzdispne") && !has("zzsenkop")) {
          score -= 16; notes.push("Akut koroner / aort tablosu için göğüs ağrısı veya dispne yok (−16)");
        }
        // ---- süre profilinin hastalığa özel değerlendirilmesi ----
        // Her hastalığın kendi tipik semptom süresi aralığı vardır (ör. anksiyete atağı saatler, tüberküloz haftalar–aylar).
        if (durDays != null && d.duration && (d.duration.min != null || d.duration.max != null)) {
          var dMin = d.duration.min, dMax = d.duration.max;
          var tooShort = dMin != null && durDays < dMin;
          var tooLong = dMax != null && durDays > dMax;
          if (!tooShort && !tooLong) {
            score += 2;
            notes.push("Süre uyumu: " + v.durationLabel + " bu hastalık için tipik (" + d.duration.label + ")");
          } else {
            var ratio = tooShort ? (dMin / Math.max(durDays, 0.0001)) : (durDays / dMax);
            var logGap = Math.log(Math.max(ratio, 1.01));
            var durPen = Math.min(22, Math.round(6 + logGap * 6));
            score -= durPen;
            if (durPen >= 18) ruleCap = Math.min(ruleCap, 55);
            notes.push("Süre uyumsuz: " + v.durationLabel + "; bu hastalıkta tipik " + d.duration.label + " (−" + durPen + ")");
          }
        }
        if (d.id === "ust_solunum_yolu_enfeksiyonu") {
          if ((has("zzoksuruk") || has("zzbogazagrisi")) && !has("zzdispne") && durDays != null && durDays <= 7) {
            score += 4; notes.push("Akut başlangıçlı öksürük/boğaz ağrısı; dispne yok → ÜSYE ile uyumlu (+4)");
          }
        }
        if (d.id === "pnomoni" && has("zzopasite") && has("zzoksuruk")) {
          score += 6; notes.push("Öksürük + grafide infiltrat pnömoniyi destekliyor (+6)");
        }
        if (d.id === "yanik" && !has("zzyanik") && !has("zzyara") && !has("zzduman")) {
          score -= 22; notes.push("Yanık öyküsü / yanık veya duman maruziyeti belirtilmedi (−22)");
        }
        if (d.id === "panik_atak" && !has("zzdispne") && !has("zzgogusagrisi") && !has("zztasikardi") && !has("zzvertigo") && !has("zzsenkop") && !has("zzajitasyon")) {
          score -= 16; notes.push("Panik atak için çarpıntı / dispne / göğüs ağrısı / baş dönmesi / ajitasyon yok (−16)");
        }
        if (d.id === "dismenore" && (v.sex === "male" || !has("zzkarinagrisi"))) {
          score -= 28; notes.push("Dismenore için kadın cinsiyet ve pelvik/karın ağrısı gerekli (−28)");
        }
        if (d.id === "solunum_yetmezligi" && !has("zzdispne") && !has("zzsolunumyetmezligi")) {
          score -= 16; notes.push("Solunum yetmezliği için dispne / hipoksi / solunum yetmezliği bulgusu yok (−16)");
        }
        score = Math.min(score, ruleCap);
        var rawScore = score;
        var displayScore = Math.max(1, Math.min(99, Math.round(score)));
        var matchedRatio = matched.length / tokens.length;
        results.push({ rec: rec, score: displayScore, rawScore: rawScore, matched: matched, matchedRatio: matchedRatio, all: matched.length === tokens.length, notes: notes });
      });
    }
    results.sort(function (a, b) { return b.rawScore - a.rawScore || b.score - a.score || (b.matched.length - a.matched.length) || a.rec.d.name.localeCompare(b.rec.d.name, "tr"); });
    var top = results.slice(0, 8);
    var danger = flags.flags.filter(function (x) { return x.level === "danger"; });
    var tone = danger.length ? "danger" : (flags.warnings.length || (top[0] && top[0].rec.d.urgent === "kirmizi") ? "warn" : (top.length ? "ok" : "info"));
    var activeFlagTitles = top.slice(0, 3).filter(function (x) { return x.rec.d.urgent === "kirmizi"; }).map(function (x) { return x.rec.d.name; });
    return { vitals: v, flags: flags, tokens: tokens, mainTokens: mainTokens, softTokens: softTokens, results: top, allCount: results.length, tone: tone, activeFlagTitles: activeFlagTitles };
  }

  var FREQ_LABEL = { 0: "Çok sık", 1: "Sık", 2: "Orta", 3: "Az görülen" };
  function badgename(urgent) { return urgent === "kirmizi" ? "KIRMIZI" : urgent === "sari" ? "SARI" : "YEŞİL"; }
  function urgentClass(urgent) { return urgent === "kirmizi" ? "urgent-red" : urgent === "sari" ? "urgent-yellow" : "urgent-green"; }

  function renderVitalChips(v) {
    var out = [];
    if (v.age != null) out.push("Yaş: " + (v.age < 1 ? Math.round(v.age * 12) + " ay" : v.age + " yaş"));
    if (v.sex) out.push("Cinsiyet: " + (v.sex === "female" ? "Kadın" : "Erkek"));
    if (v.pregnant) out.push("Gebelik: Var");
    if (v.sbp != null || v.dbp != null) out.push("TA: " + (v.sbp != null ? v.sbp : "?") + "/" + (v.dbp != null ? v.dbp : "?") + " mmHg");
    if (v.spo2 != null) out.push("SpO₂: %" + v.spo2);
    if (v.hr != null) out.push("Nabız: " + v.hr + "/dk");
    if (v.rr != null) out.push("Solunum: " + v.rr + "/dk");
    if (v.temp != null) out.push("Ateş: " + String(v.temp).replace(".", ",") + " °C");
    if (v.gks != null) out.push("GKS: " + v.gks);
    if (v.glucose != null) out.push("Glukoz: " + v.glucose + " mg/dL");
    if (v.lactate != null) out.push("Laktat: " + String(v.lactate).replace(".", ",") + " mmol/L");
    if (v.durationLabel) out.push("Süre: " + v.durationLabel + (v.durationDays <= 7 ? " (akut)" : v.durationDays >= 30 ? " (kronik)" : ""));
    return out;
  }

  function renderResult(rawText, res) {
    var out = $("#triageResult");
    if (!out) return;
    var v = res.vitals;
    var vit = renderVitalChips(v);
    var html = "";
    if (!res.tokens.length && !vit.length && !res.flags.flags.length) {
      out.innerHTML = '<div class="triage-empty">Hasta bilgisini yazın (yaş, cinsiyet, şikâyet, vital bulgular) veya örneklerden birini seçin.</div>';
      return;
    }
    var toneClass = res.tone === "danger" ? "tone-danger" : res.tone === "warn" ? "tone-warn" : res.tone === "ok" ? "tone-ok" : "tone-info";
    var triageLabel = res.tone === "danger" ? "KIRMIZI ÖNCELİK — acil değerlendirme" : res.tone === "warn" ? "SARI ÖNCELİK — yakın değerlendirme" : "YEŞİL / düşük öncelik — hekim değerlendirmesi yine de gerekli";
    html += '<div class="triage-summary ' + toneClass + '">' +
      '<div class="triage-summary-head"><span class="triage-badge">Ön triyaj</span><strong>' + esc(triageLabel) + "</strong></div>" +
      '<p class="triage-disclaimer">Bu ekran bir tanı aracı değil, yazdığınız bilgilerden çıkarılan ön değerlendirme ve hatırlatmadır. Kesin değerlendirme hekim muayenesi, vital bulgular, EKG/lab/görüntüleme ve kurum protokolüyle yapılır.</p>' +
      (vit.length ? '<div class="triage-chips"><span class="triage-chips-label">Çıkarılan bilgiler:</span>' + vit.map(function (x) { return '<span class="t-chip">' + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      "</div>";
    if (res.flags.flags.length || res.flags.warnings.length) {
      html += '<div class="triage-flags">';
      res.flags.flags.forEach(function (x) {
        html += '<div class="triage-flag flag-' + x.level + '"><strong>🚩 ' + esc(x.title) + "</strong><span>" + esc(x.detail) + "</span></div>";
      });
      res.flags.warnings.forEach(function (x) {
        html += '<div class="triage-flag flag-warn"><strong>⚠️ ' + esc(x.title) + "</strong><span>" + esc(x.detail) + "</span></div>";
      });
      html += "</div>";
    }
    if (res.tokens.length) {
      html += '<div class="triage-recognized"><span class="triage-chips-label">Değerlendirilen belirti/ifadeler:</span>' + res.tokens.map(function (t) { return '<span class="t-chip">' + esc(tokenLabel(t)) + "</span>"; }).join("") + "</div>";
    }
    if (res.results.length) {
      html += '<div class="triage-results-head"><h2>Olası ön tanılar <small>(belirti uyumu + görülme sıklığına göre; kesin olasılık değil)</small></h2><span class="triage-results-count">' + res.allCount + " aday içinden ilk " + res.results.length + "</span></div>";
      html += '<ol class="triage-list">';
      res.results.forEach(function (item, i) {
        var d = item.rec.d;
        var missingLabels = (res.mainTokens || res.tokens).filter(function (t) { return item.matched.indexOf(t) === -1; }).map(tokenLabel);
        var mainMatched = (res.mainTokens || res.tokens).filter(function (t) { return item.matched.indexOf(t) !== -1; }).map(tokenLabel);
        var softMatched = (res.softTokens || []).filter(function (t) { return item.matched.indexOf(t) !== -1; }).map(tokenLabel);
        html += '<li class="triage-item">' +
          '<div class="triage-item-head"><span class="triage-rank">' + (i + 1) + '</span><div class="triage-item-title"><a href="' + esc(d.href) + '">' + esc(d.name) + '</a><span class="urgent ' + urgentClass(d.urgent) + '">' + badgename(d.urgent) + '</span><span class="triage-cat">' + esc(item.rec.d.cat || "") + '</span>' + (d.freq != null ? '<span class="triage-freq freq-' + d.freq + '" title="Acil başvuruda görülme sıklığı (pratik sıralama)">' + esc(FREQ_LABEL[d.freq] || "") + '</span>' : "") + '</div><span class="triage-score">' + item.score + '<small>% uyum</small></span></div>' +
          '<div class="triage-bar"><span style="width:' + item.score + '%"></span></div>' +
          '<div class="triage-matchline"><strong>Eşleşen:</strong> ' + ((mainMatched.length || softMatched.length) ? mainMatched.concat(softMatched).map(function (x) { return '<span class="t-chip ok">' + esc(x) + "</span>"; }).join("") : "—") + "</div>" +
          (item.notes && item.notes.length ? '<div class="triage-notes">' + item.notes.map(function (n) { return '<span class="triage-note' + (/uyumsuz|−\d/.test(n) ? " is-warn" : "") + '">' + esc(n) + "</span>"; }).join("") + "</div>" : "") +
          (d.redflag ? '<div class="triage-redflag"><strong>Kırmızı bayrak:</strong> ' + esc(String(d.redflag).replace(/\*\*/g, "")) + " <a href=\"" + esc(d.href) + "\">Sayfayı aç →</a></div>" : '<div class="triage-open"><a href="' + esc(d.href) + '">Hastalık sayfasını aç →</a></div>') +
          "</li>";
      });
      html += "</ol>";
      html += '<p class="triage-footnote">Eşleşme puanı; yazdığınız ifadelerin hastalık sayfasındaki klinik/ayırıcı/lab içerikleriyle örtüşmesine ve acilde görülme sıklığına (Türkiye acil pratiği için pratik sıklık sıralaması) dayanır. Sıralama kesin tanı olasılığı değildir; vital bulgular ve hekim muayenesi her zaman önceliklidir.</p>';
    } else {
      html += '<div class="triage-empty">Yazdığınız bilgilerden eşleşen bir hastalık bulunamadı. Belirtileri daha açık yazabilir veya <a href="arama.html">tüm acillerde arama</a> yapabilirsin. Kırmızı bayrak varsa acil değerlendirmeyi geciktirme.</div>';
    }
    out.innerHTML = html;
    out.dataset.lastText = rawText;
    out.dataset.lastSummary = buildSummary(rawText, res);
  }

  function buildSummary(rawText, res) {
    var lines = ["ACİL ÖN DEĞERLENDİRME NOTU", "Tarih: " + new Date().toLocaleString("tr-TR")];
    var vit = renderVitalChips(res.vitals);
    if (vit.length) lines.push("Çıkarılan bilgiler: " + vit.join(", "));
    lines.push("Hasta ifadesi: " + rawText.trim());
    if (res.flags.flags.length) {
      lines.push("", "Kırmızı bayraklar:");
      res.flags.flags.forEach(function (x) { lines.push("- " + x.title + ": " + (x.detail || "")); });
    }
    if (res.flags.warnings.length) {
      lines.push("", "Uyarılar:");
      res.flags.warnings.forEach(function (x) { lines.push("- " + x.title + ": " + (x.detail || "")); });
    }
    if (res.results.length) {
      lines.push("", "Olası ön tanılar (belirti uyumu + görülme sıklığına göre):");
      res.results.forEach(function (x, i) {
        var fl = FREQ_LABEL[x.rec.d.freq] || "";
        lines.push((i + 1) + ". " + x.rec.d.name + " (" + x.score + "% uyum" + (fl ? "; " + fl : "") + "; " + badgename(x.rec.d.urgent) + ")");
        if (x.matched.length) lines.push("   Eşleşen: " + x.matched.map(tokenLabel).join(", "));
      });
    }
    lines.push("", "Not: Bu ön değerlendirme tanı koydurmaz; hekim muayenesi ve klinik karar esastır.");
    return lines.join("\n");
  }

  function initTriage() {
    var input = $("#triageText");
    if (!input) return;
    var photos = [];
    var fileInput = $("#triagePhotos");
    var photoBtn = $("#triagePhotoBtn");
    var photoList = $("#photoList");
    var resultEl = $("#triageResult");
    var btn = $("#triageAnalyze");
    var clearBtn = $("#triageClear");
    var copyBtn = $("#triageCopy");
    var printBtn = $("#triagePrint");
    var photoNote = $("#triagePhotoNote");
    var chips = $$(".triage-example");
    var timer = null;

    function renderPhotos() {
      if (!photoList) return;
      if (!photos.length) { photoList.innerHTML = ""; if (photoNote) photoNote.hidden = true; return; }
      if (photoNote) photoNote.hidden = false;
      photoList.innerHTML = photos.map(function (p, i) {
        return '<div class="photo-item" data-i="' + i + '"><img src="' + esc(p.url) + '" alt="Eklenen fotoğraf ' + (i + 1) + '"><div class="photo-meta"><select data-photo-type="' + i + '"><option value="other">Tür seç…</option>' + ["EKG", "Döküntü / yara", "Röntgen / USG / BT", "Lab / reçete", "Diğer"].map(function (t) { return '<option value="' + t + '"' + (p.type === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select><button type="button" class="photo-remove" data-remove="' + i + '" aria-label="Fotoğrafı kaldır">×</button></div></div>';
      }).join("");
    }
    if (photoBtn && fileInput) photoBtn.addEventListener("click", function () { fileInput.click(); });
    if (fileInput) fileInput.addEventListener("change", function () {
      Array.prototype.forEach.call(fileInput.files || [], function (file) {
        if (!/^image\//.test(file.type)) return;
        photos.push({ name: file.name, url: URL.createObjectURL(file), type: "other" });
      });
      fileInput.value = "";
      renderPhotos();
    });
    if (photoList) {
      photoList.addEventListener("click", function (e) {
        var b = e.target.closest("[data-remove]"); if (!b) return;
        var i = Number(b.getAttribute("data-remove"));
        if (photos[i]) { try { URL.revokeObjectURL(photos[i].url); } catch (err) {} photos.splice(i, 1); renderPhotos(); }
      });
      photoList.addEventListener("change", function (e) {
        var s = e.target.closest("[data-photo-type]"); if (!s) return;
        var i = Number(s.getAttribute("data-photo-type")); if (photos[i]) photos[i].type = s.value;
      });
    }
    var dataWaiting = false;
    // Arama korpusu (window.ACIL_DATA) ilk açılışta yüklenmez; değerlendirme anında gerekirse getirilir.
    function ensureData(cb) {
      if (window.ACIL_DATA) return cb();
      if (!window.ACIL_LAZY) return cb();
      if (!dataWaiting) {
        dataWaiting = true;
        if (resultEl) resultEl.innerHTML = '<div class="triage-empty">Hastalık verileri yükleniyor…</div>';
      }
      window.ACIL_LAZY.load("assets/acil-search.js").then(function () {
        dataWaiting = false;
        cb();
      }, function () {
        dataWaiting = false;
        if (resultEl) resultEl.innerHTML = '<div class="triage-empty">Hastalık verileri yüklenemedi; bağlantını kontrol edip tekrar dene.</div>';
      });
    }
    function run() {
      var raw = (input.value || "").trim();
      if (!raw) { resultEl.innerHTML = '<div class="triage-empty">Hasta bilgisini yazın veya örneklerden birini seçin.</div>'; return; }
      if (!window.ACIL_DATA) {
        ensureData(function () { if ((input.value || "").trim()) run(); });
        return;
      }
      var res = analyze(raw);
      renderResult(raw, res);
    }
    function schedule() { clearTimeout(timer); timer = setTimeout(run, 450); }
    input.addEventListener("input", schedule);
    if (btn) btn.addEventListener("click", function () { clearTimeout(timer); run(); });
    if (clearBtn) clearBtn.addEventListener("click", function () {
      input.value = ""; photos.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} }); photos = []; renderPhotos();
      if (resultEl) resultEl.innerHTML = '<div class="triage-empty">Hasta bilgisini yazın (yaş, cinsiyet, şikâyet, vital bulgular) veya örneklerden birini seçin.</div>';
      input.focus();
    });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); clearTimeout(timer); run(); }
    });
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        input.value = c.getAttribute("data-text") || c.textContent;
        clearTimeout(timer); run(); input.focus();
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && document.activeElement === input) { e.preventDefault(); clearTimeout(timer); run(); }
    });
    if (copyBtn) copyBtn.addEventListener("click", function () {
      var txt = resultEl.dataset.lastSummary || "";
      if (!txt) return;
      var done = function () { copyBtn.textContent = "Kopyalandı"; setTimeout(function () { copyBtn.textContent = "Özeti kopyala"; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, done);
      else { try { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); } catch (err) {} done(); }
    });
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
    renderPhotos();
    run();
    if (window.ACIL_LAZY && !window.ACIL_DATA) window.ACIL_LAZY.idle(function () {
      if (!window.ACIL_DATA) window.ACIL_LAZY.load("assets/acil-search.js").catch(function () {});
    }, 1500);
  }

  window.ACIL_TRIAGE = { analyze: analyze, parseVitals: parseVitals, detectRedFlags: detectRedFlags };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initTriage);
  else initTriage();
})();

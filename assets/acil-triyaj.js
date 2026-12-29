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
    zzensesertligi: "ense sertliği", zzfotofobi: "ışık hassasiyeti / fotofobi", zzpetesi: "peteşi / purpura", zzfontanelbombe: "fontanel bombeliği",
    zzfontanelcokuk: "fontanel çöküklüğü", zzsirtagrisi: "sırt ağrısı / sırta yayılım", zzgozyasiyok: "göz yaşı yokluğu",
    zzagizkurulugu: "ağız kuruluğu", zzidraraz: "az idrar / oligüri", zzantikoagulan: "antikoagülan kullanımı", zzantiplatelet: "antiplatelet kullanımı",
    zzkafatravmasi: "kafa travması", zzkolkbfarki: "iki kol arası tansiyon/nabız farkı", zztoksik: "toksik görünüm",
    zznabizyok: "nabız yok / kardiyak arrest", zzsolunumyok: "solunum yok / apne",
    zzhematuri: "idrarda kan / hematüri", zzkasagrisi: "kas ağrısı / miyalji", zzeklemagrisi: "eklem ağrısı / artralji",
    zzbelagrisi: "bel ağrısı / lumbago", zzboyunagrisi: "boyun ağrısı", zzdisagrisi: "diş ağrısı",
    zzkulakagrisi: "kulak ağrısı / otalji", zzishitmekaybi: "işitme kaybı", zzkasinti: "kaşıntı / pruritus",
    zzkilokaybi: "kilo kaybı", zzgozagrisi: "göz ağrısı", zzkirmizigoz: "kırmızı göz",
    zzyutmaguclugu: "yutma güçlüğü / disfaji", zzseskisikligi: "ses kısıklığı / disfoni",
    zzburunakmasi: "burun akıntısı / rinore", zzpelvikagri: "pelvik ağrı", zzhalusinasyon: "halüsinasyon",
    "kalp": "kalp"
  };

  // Sohbet/bağlam dışı kelimeler
  var STOP = {};
  ("hasta hasta hasta kadin erkek kiz bayan bay yas yasinda yaslarinda aylik aylik gunluk gunluk sabah aksam gece gunduz dun bugun suanda simdi cok az biraz siddetli hafif orta var yok ile ve veya ama fakat ancak icin gibi kadar sonra once beri halen hala daha en cok cok cok iyi kotu iyilesme sikayet sikayeti nedeniyle dolayi acile acil servise geldi getirildi basvurdu biliniyor bilinmiyor bilinmeyen o ö şu bu bir iki uc dort bes alti yedi sekiz dokuz on tane kisi bebek cocuk yetiskin hastasi oykusu oykusunde mevcut degil mi mu mudur midir ve/veya çok sadece yalniz yalnizca baska diger").split(/\s+/).forEach(function (w) { STOP[w] = true; });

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
    var DATA = window.ACIL_TRIAGE_DATA || window.ACIL_DATA;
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
    if (v.age != null && v.ageMonths == null) v.ageMonths = Math.round(v.age * 12);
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
    v = enrichClinicalContext(f, v);
    return v;
  }

  // Yapılandırılmış klinik bağlam: lab, EKG, gebelik haftası, bilinen hastalık/ilaçlar
  function enrichClinicalContext(f, v) {
    var labs = {}, ecg = {};
    function num(re) { var m = f.match(re); return m ? parseFloat(String(m[1]).replace(",", ".")) : null; }
    var wbc = num(/(?:wbc|lokosit|beyaz\s*kan(?:\s*hucresi)?)\s*[:\-]?\s*(\d{1,3}(?:[.,]\d+)?)/);
    if (wbc != null) { if (wbc > 100) wbc = Math.round(wbc / 100) / 10; labs.wbc = wbc; }
    var crp = num(/(?:crp|c-?reaktif\s*protein)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/);
    if (crp != null) labs.crp = crp;
    else if (/(?:crp|c-?reaktif\s*protein).{0,20}(yuksek|artmis|pozitif|\+)/.test(f)) labs.crpYuksek = true;
    var cr = num(/(?:kreatinin|creatinin)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (cr != null) labs.kreatinin = cr;
    var gfr = num(/(?:egfr|gfr|crcl|kreatinin\s*klirensi)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (gfr != null) labs.gfr = gfr;
    var k = num(/(?:\bpotasyum\b|\bk\b)\s*[:\-]?\s*(\d(?:[.,]\d+)?)/); if (k != null && k >= 1.5 && k <= 9) labs.potasyum = k;
    var na = num(/(?:\bsodyum\b|\bna\b)\s*[:\-]?\s*(\d{2,3})/); if (na != null && na >= 90 && na <= 190) labs.sodyum = na;
    var plt = num(/(?:trombosit|plt)\s*[:\-]?\s*(\d{1,3}(?:[.,]\d+)?)/); if (plt != null) { if (plt > 1000) plt = Math.round(plt / 100) / 10; labs.trombosit = plt; }
    var hb = num(/(?:hb|hemoglobin)\s*[:\-]?\s*(\d{1,2}(?:[.,]\d+)?)/); if (hb != null) labs.hb = hb;
    var ph = num(/(?:\bph\b)\s*[:\-]?\s*(\d(?:[.,]\d+)?)/); if (ph != null && ph >= 6.5 && ph <= 7.8) labs.ph = ph;
    var pco2 = num(/(?:paco2|pco2)\s*[:\-]?\s*(\d{2,3})/); if (pco2 != null) labs.paco2 = pco2;
    var hco3 = num(/(?:hco3|bikarbonat)\s*[:\-]?\s*(\d{1,2})/); if (hco3 != null) labs.hco3 = hco3;
    var lac = v.lactate != null ? v.lactate : num(/(?:laktat|lactate|\blac\b)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (lac != null) labs.laktat = lac;
    if (v.glucose != null) labs.glukoz = v.glucose;
    if (/(?:troponin|hs-?troponin).{0,32}(yuksek|artmis|yukselmis|yukseliyor|pozitif|\+|saptandi)/.test(f)) labs.troponinYuksek = true;
    else { var trop = num(/(?:troponin|hs-?troponin)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (trop != null && trop > 0.04) labs.troponinYuksek = true; }
    var dd = num(/(?:d-?dimer|ddimer)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (dd != null) labs.dDimer = dd;
    else if (/(?:d-?dimer|ddimer).{0,20}(yuksek|pozitif|artmis)/.test(f)) labs.dDimerYuksek = true;
    var lip = num(/(?:lipaz|amilaz)\s*[:\-]?\s*(\d+(?:[.,]\d+)?)/); if (lip != null) labs.lipazAmilaz = lip;
    if (/(?:keton).{0,18}(yuksek|pozitif|var|\+)|ketonuri|ketonemi/.test(f)) labs.keton = true;
    if (/(?:st\s*(?:segment\s*)?(?:elevasyon|yuksel|yuksek)|st\s*elevasyon|st\s*yuksel|st\s*↑)/.test(f)) ecg.stElev = true;
    if (/(?:st\s*(?:segment\s*)?(?:depresyon|dusuk|cokme|deprese)|st\s*depresyon|st\s*dusuk)/.test(f)) ecg.stDep = true;
    if (/(?:atriyal\s*fibrilasyon|\baf\b|duzensiz\s*(?:rr|ritim|nabiz))/i.test(f)) ecg.af = true;
    if (/(?:qrs\s*(?:genis|> ?120|>= ?120)|genis\s*qrs)/.test(f)) ecg.wideQRS = true;
    if (/(?:uzamis\s*qt|qt\s*(?:uzun|> ?500|>= ?500)|qtc\s*(?:uzun|> ?500|>= ?500))/.test(f)) ecg.uzunQT = true;
    var pw = f.match(/(\d{1,2})\s*(?:haftalik|hafta)\s*(?:gebe|hamile)/) || f.match(/gebelik\s*[:\-]?\s*(\d{1,2})\s*hafta/) || f.match(/(\d{1,2})\s*hafta\s*gebe/);
    if (pw) { v.pregnancyWeeks = parseInt(pw[1], 10); v.pregnant = true; }
    var ctx = [];
    [
      [/antikoagulan|varfarin|warfarin|noak|doak|apiksaban|rivaroksaban|dabigatran|edoksaban|enoksaparin|heparin|lmwh|clexane/, "antikoagulan"],
      [/antiplatelet|aspirin|asetilsalisilik|\basa\b|klopidogrel|tikagrelor|prasugrel/, "antiplatelet"],
      [/immunsupres|immunosupres|bagisiklik\s*baski|kemoterapi|transplant|prednizolon|metotreksat|biyolojik\s*ajan|steroid/, "immunsupresyon"],
      [/kbh|kronik\s*bobrek|diyaliz|hemodiyaliz/, "kbh"],
      [/kalp\s*yetmezligi|sol\s*ventrikul\s*ejeksiyon|\bef\s*<?\s*%?35/, "kalp_yetmezligi"],
      [/koah|kronik\s*obstruktif/, "koah"],
      [/\bastim\b/, "astim"],
      [/diyabet|\bdm\b|seker\s*hastaligi/, "diyabet"],
      [/hipertansiyon|\bht\b|tansiyon\s*hastaligi/, "hipertansiyon"],
      [/notropeni|notropenik|mutlak\s*notrofil|lokopeni/, "notropeni"],
      [/gebelik|gebe|hamile/, "gebe"],
      [/kanser|malignite|tumor|metastaz/, "malignite"],
      [/sigara|sigara\s*iciyor/, "sigara"],
      [/alkol|alkolik/, "alkol"],
      [/travma|kaza|darp|dusme|fall/, "travma"]
    ].forEach(function (r) { if (r[0].test(f) && ctx.indexOf(r[1]) === -1) ctx.push(r[1]); });
    Object.keys(labs).forEach(function (key) { if (labs[key] == null) delete labs[key]; });
    v.labs = labs; v.ecg = ecg; v.context = ctx;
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

  // ---------------------------------------------------------------------------
  // Negasyon, yazım hatası toleransı ve yapılandırılmış kırmızı bayraklar
  // ---------------------------------------------------------------------------
  function editDistLocal(a, b) {
    if (a === b) return 0;
    var m = a.length, n = b.length, i, j;
    if (!m) return n;
    if (!n) return m;
    var prev = [], cur = [];
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur[0] = i;
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      var tmp = prev; prev = cur; cur = tmp;
    }
    return prev[n];
  }
  function splitNegated(folded) {
    var raw = String(folded || "");
    var positive = [], negatives = [];
    var NEG_SRC = "\\b(?:yok(?:tur|tu|mus|muydu)?|degil(?:dir|mis)?|olmayan|olmayacak|olmad\\w*|olmuyor|olmamis|bulunm\\w*|gorulm\\w*|cikm[ai]\\w*|yapmad\\w*|yapmiyor|yapmamis|yapmayacak|yapilm\\w*|kullanm\\w*yor|kullanmad\\w*|kullanilm\\w*|icm\\w*yor|icmedi|icmemis|icilm\\w*|alm\\w*yor|almadi|almamis|alinm\\w*|gelmedi|gelmiyor|gelmemis|tarif\\s+etm\\w*|mevcut\\s+degil|saptanm\\w*|rastlanm\\w*|izlenm\\w*)\\b";
    var POS_SRC = "\\b(?:var|vardir|varmis|mevcut)\\b";
    var PROT_SRC = "\\b(?:goz\\s+yasi\\s+(?:yok\\w*|gelmiyor|yoklugu)|gozlerde\\s+yas\\s+yok\\w*|idrar\\s+(?:yok\\w*|az\\w*|cikmiyor|yapmiyor|gelmiyor)|idrari\\s+(?:yok\\w*|az\\w*)|az\\s+idrar|oliguri\\w*|anuri\\w*|nabiz\\s+(?:yok\\w*|yoktur|almiyor)|nabzi\\s+yok\\w*|solunum\\s+(?:yok\\w*|durdu|almiyor)|solunumu\\s+yok\\w*|nefes\\s+(?:almiyor|durdu|yok\\w*)|bilinc\\w*\\s+(?:yok\\w*|kapali)|bilinci\\s+kapali|uyanik\\s+degil)\\b";
    var EDGE_CONN = /^(?:[-–,;.!?|]|\b(?:ve|veya|ile)\b)\s*/i;
    var EDGE_CONN_END = /\s*(?:[-–,;.!?|]|\b(?:ve|veya|ile)\b)$/i;
    function clean(s) { return String(s || "").replace(/\s+/g, " ").trim(); }
    function addPos(s) {
      s = clean(s).replace(EDGE_CONN, "").replace(EDGE_CONN_END, "").trim();
      if (s) positive.push(s);
    }
    function addNeg(s) {
      s = clean(s).replace(EDGE_CONN, "").replace(EDGE_CONN_END, "").trim();
      if (s) negatives.push(s);
    }
    function markerList(text) {
      var protRanges = [];
      var re = new RegExp(PROT_SRC, "gi");
      var m;
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        protRanges.push({ start: m.index, end: m.index + m[0].length });
      }
      function insideProt(s, e) {
        for (var p = 0; p < protRanges.length; p++) {
          if (s < protRanges[p].end && e > protRanges[p].start) return true;
        }
        return false;
      }
      var markers = [];
      protRanges.forEach(function (r) { markers.push({ start: r.end, end: r.end, kind: "pos" }); });
      re = new RegExp(NEG_SRC, "gi");
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        if (insideProt(m.index, m.index + m[0].length)) continue;
        markers.push({ start: m.index, end: m.index + m[0].length, kind: "neg" });
      }
      re = new RegExp(POS_SRC, "gi");
      while ((m = re.exec(text))) {
        if (!m[0].length) { re.lastIndex++; continue; }
        if (insideProt(m.index, m.index + m[0].length)) continue;
        var after = text.slice(m.index + m[0].length, m.index + m[0].length + 20);
        if (/^\s*(?:degil|olmayan|yok)\b/i.test(after)) continue;
        markers.push({ start: m.index, end: m.index + m[0].length, kind: "pos" });
      }
      markers.sort(function (a, b) { return a.start - b.start || a.end - b.end; });
      var out = [];
      markers.forEach(function (mk) {
        var last = out[out.length - 1];
        if (last && mk.start < last.end) return;
        out.push(mk);
      });
      return out;
    }
    function processClause(text) {
      text = clean(text);
      if (!text) return;
      var markers = markerList(text);
      if (!markers.length) { addPos(text); return; }
      var cursor = 0;
      markers.forEach(function (mk) {
        var seg = text.slice(cursor, mk.start);
        if (mk.kind === "neg") addNeg(seg); else addPos(seg);
        cursor = mk.end;
      });
      var tail = text.slice(cursor);
      if (clean(tail)) addPos(tail);
    }
    var chunks = raw.split(/(?:[;.!?\n]+|\b(?:ama|ancak|fakat|lakin|oysa|halbuki)\b)/i);
    chunks.forEach(function (chunk) {
      chunk = clean(chunk);
      if (!chunk) return;
      var subs = chunk.split(/\s*,\s*/).map(clean).filter(Boolean);
      var groups = subs.map(function (s) { return { text: s, markers: markerList(s) }; });
      // Virgülle sıralanmış çıplak belirtileri izleyen olumsuz ifadeye bağla: "ateş, öksürük yok" → ikisi de yok
      for (var i = groups.length - 2; i >= 0; i--) {
        var cur = groups[i], nxt = groups[i + 1];
        if (!cur.text || !nxt.text) continue;
        var curBare = cur.markers.length === 0 && !/\d/.test(cur.text) &&
          !/(?:yuksek|dusuk|pozitif|negatif|var|yok|mevcut|cok|siddetli|hafif|orta|normal|anormal)/i.test(cur.text);
        var nextHasNeg = nxt.markers.some(function (m) { return m.kind === "neg"; });
        var nextLastKind = nxt.markers.length ? nxt.markers[nxt.markers.length - 1].kind : "";
        if (curBare && nextHasNeg && nextLastKind === "neg") {
          nxt.text = cur.text + ", " + nxt.text;
          nxt.markers = markerList(nxt.text);
          cur.text = "";
        }
      }
      groups.forEach(function (g) { if (g.text) processClause(g.text); });
    });
    return { positive: positive.join(" ").replace(/\s+/g, " ").trim(), negatives: negatives };
  }
  var FUZZY_TERMS = [
    "gogus agrisi", "gogus sikismasi", "nefes darligi", "nefes yetmezligi", "karin agrisi", "bas agrisi", "bas donmesi", "bogaz agrisi",
    "idrar yaparken yanma", "idrar yanmasi", "sik idrara cikma", "kalp krizi", "kalp yetmezligi", "tansiyon dusuk", "tansiyon yuksek",
    "bayilma", "bilinc bozuklugu", "bilinc bulanikligi", "ates", "oksuruk", "balgam", "bulanti", "kusma", "ishal", "kabizlik", "halsizlik",
    "titreme", "terleme", "sislik", "kizariklik", "dokuntu", "kasilma", "nobet", "havale", "felc", "inme", "yuz kaymasi", "konusma bozuklugu",
    "gorme bulanikligi", "ense sertligi", "isiga bakamama", "fotofobi", "sirt agrisi", "sirta yayilan agri", "goz yasi yok", "agiz kurulugu",
    "az idrar", "dehidratasyon", "kanama", "kanli kusma", "kanli ishal", "siyah diski", "hematemez", "melena", "hemoptizi", "burun kanamasi",
    "yara", "kirik", "cikik", "yanik", "gebe", "hamile", "dogum", "dusuk", "zehirlenme", "ilac icti", "uyusturucu", "intihar", "kendine zarar",
    "ajitasyon", "saldirganlik", "halusinasyon", "nabiz yok", "solunum durdu", "nefes almiyor", "kardiyak arrest", "sarilik", "anemi",
    "bogaz sisligi", "dil sisligi", "dudak sisligi", "ses kisikligi", "yutma guclugu", "tukuruk yutamama", "carpinti", "duzensiz nabiz",
    "epigastrik agri", "goz arkasinda agri", "ani gorme kaybi", "kol gucsuzlugu", "bacak gucsuzlugu", "uyusma", "karincalanma", "konusamama",
    "ense sertlesmesi", "kasik agrisi", "yan agri", "kostovertebral hassasiyet", "yuksek ates", "hizli nefes", "hizli nabiz", "yavas nabiz",
    "cok su icme", "asiri susama", "gece terlemesi", "kas agrisi", "eklem agrisi", "bel agrisi", "boyun agrisi", "yutkunma guclugu"
  ];
  var FUZZY_INDEX = null;
  function getFuzzyIndex() {
    if (FUZZY_INDEX) return FUZZY_INDEX;
    var u = util();
    var normFn = function (s) { return u ? u.normalizeText(s) : fold(s); };
    FUZZY_INDEX = FUZZY_TERMS.map(function (term) {
      var ff = fold(term);
      return { words: ff.split(/\s+/).filter(Boolean), mapped: normFn(term) };
    });
    return FUZZY_INDEX;
  }
  function fuzzyAddTokens(foldedText, baseNorm) {
    var idx = getFuzzyIndex();
    var words = String(foldedText || "").replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(function (w) { return w.length >= 3 && !/^\d+$/.test(w) && !STOP[w]; });
    var added = [], present = " " + String(baseNorm || "") + " ";
    for (var i = 0; i < words.length; i++) {
      for (var n = 1; n <= 2; n++) {
        if (i + n > words.length) continue;
        var candWords = words.slice(i, i + n);
        var cand = candWords.join(" ");
        if (cand.length < 4) continue;
        for (var j = 0; j < idx.length; j++) {
          var term = idx[j];
          if (term.words.length !== n) continue;
          var target = term.words.join(" ");
          if (target.length < 4 || target[0] !== cand[0]) continue;
          if (present.indexOf(" " + term.mapped + " ") !== -1) continue;
          if (cand === target) continue;
          var ratio = 1 - editDistLocal(cand, target) / Math.max(cand.length, target.length);
          if ((n === 1 && target.length >= 4 && ratio >= 0.80) || (n === 2 && ratio >= 0.82)) {
            added.push(term.mapped);
            present += " " + term.mapped + " ";
          }
        }
      }
    }
    var uniq = [];
    added.forEach(function (x) { if (uniq.indexOf(x) === -1) uniq.push(x); });
    return uniq.join(" ");
  }

  function detectRedFlags(rawText, v, normText, posFold) {
    var f = posFold != null ? posFold : fold(rawText);
    var n = normText != null ? normText : normalize(rawText);
    var flags = [];
    var warnings = [];
    function add(level, title, detail) { flags.push({ level: level, title: title, detail: detail || "" }); }
    function warn(title, detail) { warnings.push({ title: title, detail: detail || "" }); }
    function has(t) { return (" " + n + " ").indexOf(" " + t + " ") !== -1; }
    function anyHas(arr) { for (var i = 0; i < arr.length; i++) if (has(arr[i])) return true; return false; }
    var clearMental = /(bilinci?\s+(?:acik|yerinde|normal|korumus)|tam\s+oryante|\boryante\b|\bkoopere\b)/.test(f) &&
      !/(konfu|deliry|letarj|stupor|koma|uykuya|sopor|dezoryante|oryantasyon\s+bozuk|bilinc\w*\s+(?:bozuk|bulan|kapali|kaybi|degisikligi))/.test(f);
    var alteredMental = !clearMental && (/(konfu|deliry|letarj|stupor|koma|uykuya|sopor|dezoryante|oryantasyon\s+bozuk|bilinc\w*\s+(?:bozuk|bulan|kapali|kaybi|degisikligi))/.test(f) || (v.gks != null && v.gks < 15));
    var mentalPos = alteredMental || (!clearMental && (has("zzkonfuzyon") || has("zzbilinc")));
    if (alteredMental && (v.gks == null || v.gks >= 13)) warn("Bilinç değişikliği", "Hipoglisemi, hipoksi, inme, intoksikasyon, sepsis ve metabolik nedenleri dışla; GKS takibi.");

    var months = v.ageMonths != null ? v.ageMonths : (v.age != null ? Math.round(v.age * 12) : null);
    var isChild = months != null && months < 144;

    // Kan basıncı / MAP / şok indeksi
    if (v.sbp != null && v.sbp < 90) add("danger", "Hipotansiyon", "SKB " + v.sbp + " mmHg (<90): şok/hipoperfüzyon yönünden acil değerlendirme.");
    else if (v.sbp != null && v.sbp >= 180) warn("Yüksek kan basıncı", "SKB " + v.sbp + " mmHg; hedef organ hasarı (nörolojik defisit, göğüs ağrısı, dispne, görme kaybı) araştırılmalı.");
    if (v.dbp != null && v.dbp >= 120) warn("Diyastolik KB ≥120 mmHg", "Hedef organ hasarı açısından acil değerlendirme gerekir.");
    if (isChild && v.sbp != null) {
      var pedLow = months < 12 ? 70 : (v.age <= 10 ? 70 + 2 * v.age : 90);
      if (v.sbp < pedLow) add("danger", "Çocukta yaşa göre hipotansiyon", "SKB " + v.sbp + " mmHg; yaşa göre eşik ~" + Math.round(pedLow) + " mmHg (PALS): sıvı/resüsitasyon ve sepsis değerlendirmesi.");
    }
    if (v.sbp != null && v.dbp != null) {
      var mapv = Math.round((v.sbp + 2 * v.dbp) / 3);
      v.map = mapv;
      if (mapv < 65) add("danger", "Düşük ortalama arter basıncı (MAP)", "MAP ~" + mapv + " mmHg (<65): doku perfüzyonu ve şok değerlendirmesi.");
      else if (mapv < 70) warn("Sınırda MAP", "MAP ~" + mapv + " mmHg; yakın izlem ve sıvı yanıtı değerlendirmesi.");
    }
    if (v.hr != null && v.sbp != null && v.sbp > 0) {
      var si = Math.round((v.hr / v.sbp) * 100) / 100;
      v.shockIndex = si;
      if (si >= 1.3) add("danger", "Yüksek şok indeksi", "Nabız/SKB = " + si + " (≥1.3): hipoperfüzyon/şok değerlendirmesi.");
      else if (si >= 1.0) warn("Şok indeksi yüksek", "Nabız/SKB = " + si + " (≥1.0): yakın monitör, sıvı yanıtı ve laktat değerlendirmesi.");
    }
    if (v.spo2 != null && v.spo2 < 90) add("danger", "Hipoksemi", "SpO₂ %" + v.spo2 + " (<%90): oksijen ve hava yolu/solunum değerlendirmesi.");
    else if (v.spo2 != null && v.spo2 < 94) warn("Hafif-orta hipoksemi", "SpO₂ %" + v.spo2 + " (%94 altı): oksijen ihtiyacı, akciğer oskültasyonu ve sepsis/PE değerlendirmesi.");
    if (v.gks != null && v.gks <= 8) add("danger", "Ağır bilinç bozukluğu", "GKS " + v.gks + " (≤8): hava yolu korunamaz; entübasyon/YB değerlendirmesi.");
    else if (v.gks != null && v.gks <= 12) warn("Bilinç düzeyi azalmış", "GKS " + v.gks + "; hipoglisemi, hipoksi, intoksikasyon, inme ve sepsis araştırılmalı.");

    // Nabız / solunum: çocukta yaşa özel eşikler
    if (isChild) {
      var hrHi, hrLo, rrHi;
      if (months < 1) { hrHi = 180; hrLo = 100; rrHi = 60; }
      else if (months < 12) { hrHi = 160; hrLo = 90; rrHi = 50; }
      else if (v.age < 3) { hrHi = 150; hrLo = 80; rrHi = 40; }
      else if (v.age < 6) { hrHi = 140; hrLo = 75; rrHi = 34; }
      else { hrHi = 130; hrLo = 70; rrHi = 28; }
      if (v.hr != null) {
        if (v.hr > hrHi) {
          if (v.hr > hrHi + 30) add("danger", "Çocukta belirgin taşikardi", "Nabız " + v.hr + "/dk; yaşa göre üst sınır ~" + hrHi + "/dk: hipoksi, dehidratasyon, sepsis veya aritmi değerlendir.");
          else warn("Çocukta taşikardi", "Nabız " + v.hr + "/dk; yaşa göre üst sınır ~" + hrHi + "/dk.");
        } else if (v.hr < hrLo) {
          if (v.hr < hrLo - 20) add("danger", "Çocukta belirgin bradikardi", "Nabız " + v.hr + "/dk; yaşa göre alt sınır ~" + hrLo + "/dk: hipoksi, soğuk, ilaç veya kalp bloğu araştır.");
          else warn("Çocukta bradikardi", "Nabız " + v.hr + "/dk; yaşa göre alt sınır ~" + hrLo + "/dk.");
        }
      }
      if (v.rr != null && v.rr > rrHi) {
        if (v.rr >= rrHi + 12) add("danger", "Çocukta ağır takipne", "Solunum " + v.rr + "/dk; yaşa göre üst sınır ~" + rrHi + "/dk: solunum sıkıntısı/sepsis değerlendirmesi.");
        else warn("Çocukta takipne", "Solunum " + v.rr + "/dk; yaşa göre üst sınır ~" + rrHi + "/dk.");
      }
    } else {
      if (v.hr != null && (v.hr > 130 || v.hr < 40)) add("danger", "Ciddi taşikardi/bradikardi", "Nabız " + v.hr + "/dk: hemodinamik bozulma riski, EKG ve monitorizasyon.");
      else if (v.hr != null && (v.hr > 110 || v.hr < 50)) warn("Nabız anormalliği", "Nabız " + v.hr + "/dk; EKG ve vital takibi.");
      if (v.rr != null && v.rr >= 30) add("danger", "Ağır takipne", "Solunum sayısı " + v.rr + "/dk (≥30): solunum yetmezliği/sepsis/PE araştırılmalı.");
      else if (v.rr != null && v.rr >= 22) warn("Takipne", "Solunum sayısı " + v.rr + "/dk; hipoksi ve sepsis açısından değerlendir.");
    }
    if (v.temp != null && v.temp >= 40) warn("Yüksek ateş", "Vücut sıcaklığı " + v.temp + "°C; sepsis, menenjit ve hipertermi sendromları araştırılmalı.");
    if (v.temp != null && v.temp < 35) warn("Hipotermi", "Vücut sıcaklığı " + v.temp + "°C; hipotermi ve sepsis değerlendirilmeli.");
    if (v.glucose != null && v.glucose < 54) add("danger", "Hipoglisemi", "Glukoz " + v.glucose + " mg/dL (<54): K kontrolü, hemen glukoz replasmanı ve neden araştırması.");
    else if (v.glucose != null && v.glucose < 70) warn("Sınırda hipoglisemi", "Glukoz " + v.glucose + " mg/dL (<70): semptom, K ve tekrarlayan ölçüm değerlendirmesi.");
    if (v.lactate != null && v.lactate >= 4) add("danger", "Yüksek laktat", "Laktat " + v.lactate + " mmol/L (≥4): doku hipoperfüzyonu/şok açısından acil değerlendirme.");
    else if (v.lactate != null && v.lactate >= 2) warn("Laktat yüksekliği", "Laktat " + v.lactate + " mmol/L (≥2): hipoperfüzyon, sepsis ve doku hipoksisi araştırılmalı.");

    // Enfeksiyon bağlamı + qSOFA
    var infectionContext = has("zzates") || has("zzenfeksiyon") || anyHas(["zzdizuri", "zzidrarsikligi", "zzpnomoni", "zzbalgam", "zzishal", "zzdokuntu", "zzoksuruk"]) || (v.temp != null && v.temp >= 38);
    var q = 0;
    if (v.rr != null && v.rr >= 22) q++;
    if (v.sbp != null && v.sbp <= 100) q++;
    if (mentalPos) q++;
    v.qsofa = infectionContext ? q : null;
    if (infectionContext && q >= 2) add("danger", "Sepsis / qSOFA ≥2", "qSOFA " + q + "/3 (RR ≥22, SKB ≤100, GKS <15/bilinç değişikliği): sepsis protokolü, laktat, kan kültürü, kaynak arama ve ilk 1 saatte antibiyotik değerlendirmesi.");
    if (infectionContext && ((v.sbp != null && v.sbp < 90) || (v.lactate != null && v.lactate >= 2) || mentalPos || anyHas(["zzsok", "zzhipotansiyon"]))) add("danger", "Sepsis / septik şok değerlendirmesi", "Enfeksiyon + hipotansiyon/laktat ≥2/bilinç değişikliği: 30 mL/kg dengeli kristalloid, kültür sonrası uygun antibiyotik, vazopresör ve YB değerlendirmesi.");

    // Semptom kümeleri
    var hasChest = has("zzgogusagrisi") || /(gogus agri|gogus sikis|prekordiyal|kalp krizi|chest pain)/.test(f);
    var hasDyspnea = has("zzdispne") || has("zzsolunumyetmezligi") || /(nefes darl|nefes alam|dispne|solunum sikinti|solunum zorlugu|chest pain|zzdispne)/.test(f);
    if (hasChest) add("danger", "Göğüs ağrısı", "Akut koroner sendrom, aort diseksiyonu, PE veya perikardit dışlanana kadar acil değerlendirme; ≤10 dakikada 12 derivasyon EKG ve troponin.");
    if (hasDyspnea && !hasChest) warn("Nefes darlığı", "SpO₂, solunum işi ve akciğer oskültasyonu; hipoksi varsa kırmızı öncelik.");
    var hasBackPain = has("zzsirtagrisi") || /(sirtina|sirtina|sirt|arkasina|kurek arasina|omuzlar arasina).{0,25}(yayil|agri)/.test(f);
    var armBpDiff = has("zzkolkbfarki") || /(iki|her iki)\s*kol.{0,30}(tansiyon|kb|nabiz).{0,20}fark/.test(f) || /(tansiyon|kb|nabiz).{0,15}farki/.test(f);
    if ((hasChest && hasBackPain) || (hasBackPain && (has("zzsenkop") || has("zzinme"))) || (armBpDiff && (hasChest || hasBackPain))) {
      add("danger", "Aort diseksiyonu düşündüren bulgular", (hasBackPain ? "Göğüs/sırt ağrısı sırta yayılıyor" : "Vasküler ağrı") + (armBpDiff ? "; iki kol arası tansiyon/nabız farkı var" : "") + ": iki koldan TA, EKG, damar yolu ve acil BT anjiyografi; kardiyovasküler/cerrahi konsültasyon. Analjezi ve kalp hızı/TA kontrolü (kontrendikasyon yoksa beta blokör).");
    }
    var neuro = has("zzinme") || /(felc|inme|yuz kayma|yuz kaymasi|kol(da)?\s*gucsuz|bacak(ta)?\s*gucsuz|konusma bozuk|afazi|dizartri|hemiparezi|uyusma|karincalanma)/.test(f);
    if (neuro) add("danger", "Fokal nörolojik bulgu", "Ani fokal defisit: inme protokolü, son iyi olma zamanı, kan şekeri, acil BT ve tromboliz/trombektomi değerlendirmesi.");
    var meningeal = anyHas(["zzensesertligi", "zzfotofobi", "zzpetesi"]);
    if (meningeal && (has("zzates") || has("zzbasagrisi") || alteredMental || has("zzensesertligi") || has("zzpetesi"))) {
      add("danger", "Menenjit/ensefalit düşündüren bulgular", "Ateş + ense sertliği/ışık hassasiyeti/bilinç değişikliği: kan kültürü, vakit kaybetmeden seftriakson + vankomisin (± ampisilin) ve lomber ponksiyon/KİBAS değerlendirmesi; antibiyotiği LP veya BT için geciktirme.");
    }
    if (has("zzpetesi") && (has("zzates") || alteredMental || has("zzhipotansiyon"))) add("danger", "Meningokoksemi / purpura fulminans", "Ateş + peteşi/purpura ± hipotansiyon: damar yolu, hızlı antibiyotik, temaslı profilaksisi ve halk sağlığı bildirimi.");
    var anaphylaxis = /(anafilak|dudak.*sis|dil.*sis|bogaz.*sis|urtiker.*(nefes|tansiyon|bas donme)|alerji.*(hipotansiyon|nefes darlig))/.test(f) ||
      ((has("zzdispne") || has("zzhipotansiyon") || has("zzdispne") || has("zzsislik")) && /(dudak|dil|bogaz|ses kis|yutma|tukuruk|kurdesen|urtiker|alerji)/.test(f));
    if (anaphylaxis) add("danger", "Anafilaksi/şiddetli alerjik reaksiyon", "Solunum/dolaşım tutulumu varsa adrenalin 0,5 mg IM (1:1000, uyluk dış yüzü; çocuk 0,01 mg/kg, en fazla 0,5 mg) gecikmeden, 5-10 dakikada tekrar; ABCDE, O2, 20 mL/kg kristalloid. Antihistaminik tek başına yeterli değildir.");
    if (has("zznobet") || /(nobet|havale|status epileptik|kasilma.*(bilinc|uzun)|konvulziyon)/.test(f)) {
      add("danger", "Nöbet", "Aktif nöbet veya ilk nöbet: hava yolu, kapiller glukoz, benzodiazepin protokolü; 5 dakikadan uzun sürerse status epileptikus.");
      if (/status|5\s*dakik|uzun\s+sur|tekrarlayan|(?:[5-9]|[1-9]\d)\s*(?:dakika|dk)/.test(f)) add("danger", "Status epileptikus riski", "5 dakika üstü veya bilinç açılmadan tekrarlayan nöbet: ikinci basamak antiepileptik, entübasyon hazırlığı ve YB değerlendirmesi.");
    }
    if (/(hematemez|kanli kusma|melena|hematokezya|kanli ishal|mide kanamasi|vaginal kanama|gebe.*kanama|kanama.*gebe)/.test(f) || (has("zzkanama") && /(gogus|karin|kafa|gebe|vajin|makattan|kanli)/.test(f)) || has("zzkanama")) {
      var bleedUnstable = (v.sbp != null && v.sbp < 90) || (v.hr != null && v.hr > 110) || has("zzsenkop") || (v.shockIndex != null && v.shockIndex >= 1.0);
      if (bleedUnstable) add("danger", "Masif kanama / hemorajik şok", "Kanama + hipotansiyon/taşikardi/bayılma: 2 geniş IV yol, kan grubu/çapraz, transfüzyon protokolü, proksimal organ kaynağına hedefe yönelik yönetim.");
      else warn("Kanama", "Kanama miktarı ve odağı, vital bulgular; gebelikte vajinal kanama acil obstetrik değerlendirme.");
    }
    if (v.pregnant) {
      var pregHighRisk = has("zzbasagrisi") || has("zzgorme") || /epigastrik|karin ust|mide agri/.test(f) || (v.sbp != null && v.sbp >= 140) || (v.dbp != null && v.dbp >= 90);
      if (pregHighRisk) add("danger", "Gebelikte preeklampsi/HELLP uyarıcı bulguları", "Gebelik + baş ağrısı/görme bozukluğu/epigastrik ağrı/TA ≥140/90: acil obstrerik değerlendirme, proteinüri, trombosit, AST/ALT, LDH, kreatinin ve fetal izlem.");
      if (has("zzkanama") || /(kanama|vajinal kanama)/.test(f)) add("danger", "Gebelikte vajinal kanama", "Plasenta previa/ablasyon, ektopik gebelik veya erken doğum tehdidi: acil obstetrik değerlendirme, beta-hCG/ultrason, iki geniş IV yol ve kan hazırlığı.");
      if (has("zzkarinagrisi") || has("zzsenkop") || has("zzhipotansiyon")) add("danger", "Gebelikte karın ağrısı/bayılma", "Ektopik gebelik, ablasyon, uterus rüptürü veya apandisit dışlanana kadar acil obstetrik/klinik değerlendirme; beta-hCG ve obstetrik ultrason.");
      if (has("zznobet")) add("danger", "Gebelikte nöbet", "Eklampsi/status epileptikus dışlanmalı: acil obstetrik ekip, magnezyum sülfat, kan basıncı ve fetal izlem.");
    }
    var dehydSigns = 0;
    if (has("zzgozyasiyok")) dehydSigns++;
    if (has("zzagizkurulugu")) dehydSigns++;
    if (has("zzidraraz")) dehydSigns++;
    if (has("zzfontanelcokuk")) dehydSigns++;
    if (has("zzdehidratasyon")) dehydSigns += 2;
    if (dehydSigns >= 1) {
      if (dehydSigns >= 2 || isChild) add("danger", "Dehidratasyon bulguları", "Ağız kuruluğu/göz yaşı yokluğu/az idrar/fontanel çöküklüğü: kilo, oral alım, kapiller dolum ve idrar çıkışını değerlendir; çocukta ağızdan alamıyorsa 10-20 mL/kg IV/IO sıvı, elektrolit ve glukoz takibi.");
      else warn("Dehidratasyon bulgusu", "Sıvı kaybı/az oral alım, idrar çıkışı ve elektrolitleri değerlendir.");
    }
    if ((has("zzantikoagulan") || has("zzantiplatelet") || /varfarin|warfarin|apiksaban|rivaroksaban|dabigatran|edoksaban|klopidogrel|tikagrelor|prasugrel|aspirin kull/.test(f)) && (has("zzkafatravmasi") || /(kafa|bas|kafaya).{0,25}(travma|darbe|vur|carpm)/.test(f))) {
      add("danger", "Antikoagülan/antiplatelet + kafa travması", "Kanama riski yüksek: acil kraniyal BT, INR/aPTZ veya DOAC düzeyi/ilaç bilgisi, nörolojik izlem ve antagonizasyon değerlendirmesi.");
    }
    if (has("zzzehirlenme") || /(zehirlen|intoksikasyon|overdose|doz asimi|asiri doz)/.test(f)) {
      if (alteredMental || (v.spo2 != null && v.spo2 < 90) || (v.sbp != null && v.sbp < 90)) add("danger", "Zehirlenme / doz aşımı", "Hava yolu ve solunum desteği, glukoz, EKG ve laktat; toksik doz/etken ve antidot (NAC, nalokson, flumazenil seçilmez, bikarbonat vb.) değerlendirmesi; zehir danışma.");
      else warn("Zehirlenme / doz aşımı", "Etken, doz, alım zamanı ve EKG/laktat; tedavi ve gözlem süresi riskine göre planlanmalı.");
    }
    if (/(intihar|kendine zarar|kendimi oldur|yasamak istemiyorum)/.test(f)) add("danger", "İntihar/kendine zarar riski", "Güvenlik değerlendirmesi, psikiyatri konsültasyonu ve intihar riski protokolü.");
    if (has("zznabizyok") || has("zzsolunumyok") || /(solunum durdu|nabiz yok|kardiyak arrest|kardiyopulmoner arrest|apne)/.test(f)) add("danger", "Kardiyopulmoner arrest", "Hemen KPR başlat, 112/acil ekip ve defibrilatör; nabız ve solunum değerlendirmesini geciktirme.");
    if (/(testis|skrotal).{0,25}agri|haydar|testis torsiyonu/.test(f)) warn("Akut skrotal ağrı", "Testis torsiyonu cerrahi acildir; Doppler/üroloji değerlendirmesi geciktirilmesin.");
    // Aynı başlık tekrarını kaldır
    var seen = {};
    flags = flags.filter(function (x) { if (seen[x.title]) return false; seen[x.title] = 1; return true; });
    seen = {};
    warnings = warnings.filter(function (x) { if (seen[x.title]) return false; seen[x.title] = 1; return true; });
    return { flags: flags, warnings: warnings };
  }

  function extractTokens(rawText, normText) {
    var n = (normText != null ? normText : normalize(rawText)).replace(/\b\d{1,3}\s*(?:dk|dakika|dakikadir|dakikalardir|saat|saattir|saatlerdir|saatlik|gun|gundur|gunluk|hafta|haftadir|haftalik|ay|aydir|aylik|yil|yildir|yillik)\b/g, " ");
    var words = n.replace(/[^a-z0-9.\s]/g, " ").split(/\s+/).filter(Boolean);
    var tokens = [];
    var seen = {};
    var ignore = /^(?:\d+(?:[.,]\d+)?|\d+x\d+|[a-z]|ta|tansiyon|kb|sbp|dbp|skb|dkb|spo2|sat|o2|hr|kp|pulse|nabiz|nabzi|rr|ss|solunum|ates|isi|temp|gks|gcs|seker|glukoz|glu|laktat|lac|kg|cm|mmhg|mg|mcg|dl|ml|dk|saat|saattir|sattir|dakika|dakikadir|gun|gundur|hafta|haftadir|haftalik|ay|aydir|yil|yildir|yas|yasinda|aylik|erkek|kadin|bayan|kiz|gebe|hamile|gebelik|hasta|ve|ile|veya|ama|fakat|ancak|yok|var|bir|bu|su|o|icin|gibi|kadar|sonra|once|beri|sure|suresi|suredir|cok|az|hafif|orta|siddetli|acil|servis|acile|geldi|getirildi|basvurdu|bilinc|uyanik|oryante|koopere|acik|normal|stabil|sinirlarda|olculdu|bulundu|iyi|kotu|birkac|yaklasik|baskaca|diger|ayrica|ani|gecirdi|geciriyor|oldu|olmus|goruldu|gorulmus|saptandi|saptanmis|mevcut|yasadigi|uykuya|egilimli|sag|sol|sagda|solda|rontgen|rontgende|grafide|grafisinde|grafisi|bt|crp|tomografi|usg|akciger|alt|zonlarda|ince|temiz|artmis|artar|fizik|farenks|hiperemik|hiperemi|sesleri|ses|lobda|lob|lobunda|kasik|idrara|cikma|sik|sikayet\w*|varmis|varmi|serumla|serum|rahatladi|rahatlama|alanlar|alan|kirginlik|kirgin|baslayan|baslayarak|baslayip|basladi|basladı|baslayan|baslamis|baslar|baslangic|baslangicli|gelisen|gelismis|seyreden|surebilen|birlikte|beraber|karsin|nedeni|nedeniyle|sebebi|sebebiyle|bagli|olarak|olan|yapilan|yapilmis|gorulen|izlenen|saptanan|tarif|etmiyor|etmedi|olabilecegi|olabilecek|olasi|oldugu|oldugundan|gelmis|gelen|giden|yatan|yatmakta|takip|takibi|edilen|edilmis|ediyor)$/i;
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

  function buildFeatures(v, tokens, foldedRaw) {
    var f = {};
    tokens.forEach(function (t) { f[t] = 1; });
    var labs = v.labs || {}, ecg = v.ecg || {};
    if (v.sbp != null) {
      if (v.sbp < 90) f.vital_hipotansiyon = 1;
      if (v.sbp >= 180) f.vital_hipertansiyon_ciddi = 1;
      else if (v.sbp >= 140) f.vital_hipertansiyon = 1;
    }
    if (v.dbp != null && v.dbp >= 90) f.vital_hipertansiyon = 1;
    if (v.spo2 != null) { if (v.spo2 < 94) f.vital_hipoksemi = 1; if (v.spo2 < 90) f.vital_hipoksemi_ciddi = 1; }
    var child = v.age != null && v.age < 18;
    if (v.hr != null) {
      if (!child) { if (v.hr > 100) f.vital_tasikardi = 1; if (v.hr < 50) f.vital_bradikardi = 1; }
      else {
        var brady = v.age < 1 ? 100 : v.age < 6 ? 90 : v.age < 13 ? 80 : 60;
        var tachy = v.age < 1 ? 160 : v.age < 6 ? 140 : v.age < 13 ? 120 : 100;
        if (v.hr > tachy) f.vital_tasikardi = 1;
        if (v.hr < brady) f.vital_bradikardi = 1;
      }
    }
    if (v.rr != null) {
      var rrHi = !child ? 20 : (v.age < 1 ? 60 : v.age < 6 ? 40 : v.age < 13 ? 30 : 20);
      var rrLo = !child ? 10 : (v.age < 1 ? 30 : v.age < 6 ? 20 : v.age < 13 ? 14 : 12);
      if (v.rr > rrHi) f.vital_takipne = 1;
      if (v.rr < rrLo) f.vital_bradipne = 1;
    }
    if (v.temp != null) { if (v.temp >= 38) f.vital_ates = 1; if (v.temp >= 39) f.vital_yuksek_ates = 1; if (v.temp <= 35) f.vital_hipotermi = 1; }
    if (v.gks != null) { if (v.gks < 15) f.vital_bilinc_bozuk = 1; if (v.gks <= 8) f.vital_gks_dusuk = 1; }
    if (v.hr != null && v.sbp) { if (v.hr / v.sbp > 1) f.vital_sok_indeksi = 1; }
    var q = 0;
    if (v.rr != null && v.rr >= 22) q++;
    if (v.sbp != null && v.sbp <= 100) q++;
    if ((v.gks != null && v.gks < 15) || f.zzbilinc || f.zzkonfuzyon) q++;
    if (q >= 2) f.vital_qsofa_yuksek = 1;
    if (v.pregnant) f.gebe = 1;
    if (v.age != null) {
      if (v.age < 18) f.cocuk = 1; else f.eriskin = 1;
      if (v.age < 1) f.bebek = 1;
      if (v.age >= 65) { f.yasli = 1; f.yas_65_plus = 1; }
      else if (v.age >= 40) f.yas_40_64 = 1;
      else if (v.age >= 18) f.yas_18_39 = 1;
      if (v.age >= 12 && v.age <= 55) f.ureme_cagi = 1;
    }
    if (v.sex === "female") f.kadin = 1;
    if (v.sex === "male") f.erkek = 1;
    (v.context || []).forEach(function (c) { f[c] = 1; });
    if (labs.wbc != null) { if (labs.wbc > 11) f.lab_lokositoz = 1; if (labs.wbc < 4) f.lab_lokopeni = 1; }
    if ((labs.crp != null && labs.crp > 5) || labs.crpYuksek) f.lab_crp_yuksek = 1;
    if (labs.kreatinin != null && labs.kreatinin > 1.3) f.lab_kreatinin_yuksek = 1;
    if (labs.gfr != null && labs.gfr < 45) f.lab_gfr_dusuk = 1;
    if (labs.potasyum != null) {
      if (labs.potasyum > 5.2) f.lab_hiperkalemi = 1;
      if (labs.potasyum < 3.5) f.lab_hipokalemi = 1;
      if (labs.potasyum > 6) f.lab_hiperkalemi_ciddi = 1;
    }
    if (labs.sodyum != null) {
      if (labs.sodyum < 135) f.lab_hiponatremi = 1;
      if (labs.sodyum < 125) f.lab_hiponatremi_ciddi = 1;
      if (labs.sodyum > 145) f.lab_hipernatremi = 1;
    }
    if (labs.trombosit != null) { if (labs.trombosit < 150) f.lab_trombositopeni = 1; if (labs.trombosit < 100) f.lab_trombositopeni_ciddi = 1; }
    if (labs.hb != null) { if (labs.hb < 10) f.lab_anemi = 1; if (labs.hb < 7) f.lab_anemi_ciddi = 1; }
    if (labs.glukoz != null) { if (labs.glukoz < 70) f.lab_hipoglisemi = 1; if (labs.glukoz > 250) f.lab_hiperglisemi = 1; if (labs.glukoz > 400) f.lab_hiperglisemi_ciddi = 1; }
    if (labs.laktat != null) { if (labs.laktat >= 2) f.lab_laktat_yuksek = 1; if (labs.laktat >= 4) f.lab_laktat_ciddi = 1; }
    if (labs.ph != null) { if (labs.ph < 7.35) f.lab_asidoz = 1; if (labs.ph < 7.25) f.lab_asidoz_ciddi = 1; }
    if (labs.paco2 != null && labs.paco2 > 45) f.lab_hiperkapni = 1;
    if (labs.hco3 != null && labs.hco3 < 18) f.lab_hco3_dusuk = 1;
    if (labs.troponinYuksek) f.lab_troponin_yuksek = 1;
    if ((labs.dDimer != null && labs.dDimer > 500) || labs.dDimerYuksek) f.lab_ddimer_yuksek = 1;
    if (labs.lipazAmilaz != null && labs.lipazAmilaz > 120) f.lab_pankreas_enzim_yuksek = 1;
    if (labs.keton) f.lab_keton = 1;
    if (ecg.stElev) f.ekg_st_elevasyonu = 1;
    if (ecg.stDep) f.ekg_st_depresyonu = 1;
    if (ecg.af) f.ekg_af = 1;
    if (ecg.wideQRS) f.ekg_genis_qrs = 1;
    if (ecg.uzunQT) f.ekg_uzun_qt = 1;
    var raw = foldedRaw || "";
    function has(re) { return re.test(raw); }
    if (has(/konusma\s*(?:bozuk|guc)|afazi|disfazi|yuzde\s*kay|yuz\s*kaymasi|kol(?:da)?\s*gucsuz|bacak(?:ta)?\s*gucsuz|hemiparez|hemipleji|tek\s*tarafli\s*gucsuz|uyusma|felc/)) f.inme_bulgu = 1;
    if (has(/ani\s*(?:baslayan)?\s*.*bas\s*agri|simsek|thunderclap|hayatim\s*.*siddetli\s*bas\s*agri/)) f.ani_siddetli_basagrisi = 1;
    if (has(/sag\s*alt\s*(?:karin|kadran)|mcburney|\brla\b/)) f.sag_alt_karin = 1;
    if (has(/sag\s*ust\s*(?:karin|kadran)|murphy|\bruq\b/)) f.sag_ust_karin = 1;
    if (has(/epigastrik|mide\s*agrisi|karin\s*ust|sirta\s*yayil/)) f.epigastrik_agri = 1;
    if (has(/yan\s*agri|bobrek\s*agrisi|kostovertebral|\bcva\b|flank/)) f.yan_agri = 1;
    if (has(/ortopne|paroksismal\s*nokturnal|gece\s*nefes|yastik\s*sayis/)) f.ortopne = 1;
    if (has(/\bjvd\b|juguler\s*ven|boyun\s*damar/)) f.jvd = 1;
    if (has(/(?:dudak|dil|bogaz|larinks|uvula)[^.;]{0,30}(?:sism|odem)|anjiyoodem|anjiyo\s*odem|hava\s*yolu\s*odem/)) f.hava_yolu_odem = 1;
    if (has(/urtiker|kurdesen/)) f.urtiker = 1;
    if (has(/alerjen|ari\s*sok|besin\s*alerji|penisilin|ilac\s*alerji|alerji\s*oyku/)) f.alerji_oykusu = 1;
    if (has(/kanli\s*kusma|hematemez|melena|siyah\s*gayta|rektal\s*kanama|kanama/)) f.kanama_bulgusu = 1;
    if (has(/kasilma|kas\s*spazm|tonik\s*klonik/)) f.kasilma = 1;
    if (has(/bilinc\s*(?:bozuk|bulan|kapali|degis)|konfu|deliry|letarj|uyukla|oryantasyon\s*bozuk/)) f.bilinc_bozuk = 1;
    if (has(/solunum\s*sikinti|nefes\s*darligi|dispne|hava\s*acligi/)) f.dispne = 1;
    if (has(/gogus\s*(?:agri|sikis)|prekordiyal/)) f.gogus_agrisi = 1;
    if (has(/idrar\s*yaparken\s*yanma|dizuri|idrar\s*yanma/)) f.dizuri = 1;
    if (has(/intihar|kendine zarar|yasamak istemiyorum/)) f.intihar_riski = 1;
    if (has(/ani\s*gelis|ani\s*basla/)) f.ani_baslangic = 1;
    if (has(/beta\s*-?hcg.{0,18}(pozitif|\+|yuksek)|gebelik testi.{0,15}pozitif/)) f.beta_hcg_pozitif = 1;
    if (has(/stridor|havlar\s*gibi|havlama/)) f.stridor = 1;
    // Görüntüleme / yatak başı tetkik bulguları (vaka profili eşleştirmesi ve yapısal kurallar için)
    var modals = "bt|tomografi|ct|usg|ultrason|sonografi|mr|mrg|emar|graf|rontgen|goruntuleme";
    function nearAny(a, b, maxGap) {
      var gap = "(?:(?![.;]).){0," + (maxGap || 65) + "}";
      try {
        return new RegExp("(?:" + a + ")" + gap + "(?:" + b + ")").test(raw) || new RegExp("(?:" + b + ")" + gap + "(?:" + a + ")").test(raw);
      } catch (e) { return false; }
    }
    if (nearAny(modals, "apandisit|appendiks|appendiceal", 75)) f.gor_apandisit = 1;
    if (nearAny(modals, "kolesistit|safra\s+kesesi\s+duvar", 65)) f.gor_kolesistit = 1;
    if (nearAny(modals, "pankreatit|pankreas\s+odemi|pankreas\s+nekroz", 65)) f.gor_pankreatit = 1;
    if (nearAny(modals + "|safra|kolelitiazis", "safra\s+tas\w*|kolelitiazis|kolelityazis|gallstone|safra\s+kesesinde\s+tas", 65)) f.gor_safra_tasi = 1;
    if (nearAny(modals + "|bobrek|ureter|renal", "ureter\s+tas\w*|bobrek\s+tas\w*|nefrolitiazis|urolitiazis|ureterolitiazis|stone", 65)) f.gor_ureter_tasi = 1;
    if (has(/hidronefroz|hydronephrosis/)) f.gor_hidronefroz = 1;
    if (nearAny(modals, "obstruksiyon|tikaniklik|dilate\s+barsak|genislemis\s+barsak|hava\s+sivi\s+seviyesi|transition\s+point", 75)) f.gor_obstruksiyon = 1;
    if (nearAny(modals, "perforasyon|serbest\s+hava|pnoperitoneum|pneumoperitoneum", 75)) f.gor_perforasyon = 1;
    if (nearAny(modals, "apse|abse|intraabdominal\s+koleksiyon", 60)) f.gor_apse = 1;
    if (nearAny(modals + "|aort|torasik", "diseksiyon|intramural\s+hematom|aort\s+flap", 65)) f.gor_diseksiyon = 1;
    if (nearAny(modals + "|aort|koroner|serebral", "anevrizma|aneurysm", 65)) f.gor_anevrizma = 1;
    if (nearAny(modals + "|anjiyo|ctpa|btpa", "pulmoner\s+emboli|pulmonary\s+embolism|embolism|emboli", 65)) f.gor_pe = 1;
    if (nearAny(modals + "|doppler|venoz", "dvt|derin\s+ven\s+trombozu|tromboz|trombus|thrombosis", 65)) f.gor_dvt = 1;
    if (nearAny("bt|tomografi|ct|mr|mrg|emar", "intrakraniyal\s+kanama|beyin\s+kanamasi|intraserebral\s+hemoraji|intracerebral\s+hemorrhage", 80)) f.gor_bt_kanama = 1;
    if (nearAny(modals, "subaraknoid\s+kanama|subarachnoid\s+hemorrhage", 65)) f.gor_bt_sah = 1;
    if (nearAny("bt|tomografi|ct|mr|mrg|emar|difuzyon|dwi", "iskemik\s+inme|serebral\s+infarkt|akut\s+infarkt|iskemi|stroke", 70)) f.gor_bt_iskemi = 1;
    if (nearAny(modals, "kitle|tumor|tumoral|lezyon|mass", 60)) f.gor_bt_kitle = 1;
    if (nearAny("graf|rontgen|bt|tomografi|ct|usg", "pnomotoraks|pneumothorax", 60)) f.gor_pnomotoraks = 1;
    if (nearAny(modals, "efuzyon|plevral\s+mayi|perikardiyal\s+mayi|effusion", 65)) f.gor_efuzyon = 1;
    if (nearAny("usg|ultrason|sonografi|bt", "gebelik|intrauterin\s+gebelik|intrauterine\s+pregnancy", 65)) f.gor_gebelik = 1;
    if (nearAny("usg|ultrason|sonografi", "ektopik\s+gebelik|ectopic\s+pregnancy", 65)) f.gor_ektopik = 1;
    if (nearAny("ekokardiyografi|ekokardiyo|\\bek\\b|echo", "duvar\s+hareket|hipokinezi|akinezi|diskinezi|wall\s+motion", 80)) f.gor_eko_duvar_hareket = 1;
    if (nearAny("ekokardiyografi|ejeksiyon\s+fraksiyonu|\\bef\\b|echo", "dusuk|azalmis|reduced|%?\s*(?:[1-3][0-9])\b", 45)) f.gor_eko_ef_dusuk = 1;
    if (has(/kardiyak\s+tamponad|perikardiyal\s+tamponad|tamponad/)) f.gor_eko_tamponad = 1;
    return f;
  }

  var RULES_INDEX = null;
  function rulesIndex() {
    if (RULES_INDEX) return RULES_INDEX;
    var out = {};
    var rules = (window.ACIL_TRIAGE_RULES && window.ACIL_TRIAGE_RULES.rules) || [];
    rules.forEach(function (r) { if (!r || !r.disease) return; (out[r.disease] = out[r.disease] || []).push(r); });
    RULES_INDEX = out;
    return out;
  }
  function applyStructuredRules(id, F) {
    var rules = rulesIndex()[id];
    var res = { delta: 0, notes: [], cap: 99 };
    if (!rules) return res;
    rules.forEach(function (r) {
      var allOk = !r.needAll || r.needAll.every(function (x) { return !!F[x]; });
      var anyOk = !r.needAny || r.needAny.some(function (x) { return !!F[x]; });
      var forbidHit = r.forbid && r.forbid.some(function (x) { return !!F[x]; });
      var matched = allOk && anyOk && !forbidHit;
      if (matched) {
        if (r.boost) res.delta += r.boost;
        if (r.note) res.notes.push(r.note);
        if (r.cap != null) res.cap = Math.min(res.cap, r.cap);
      } else if (r.missPenalty) {
        res.delta -= r.missPenalty;
        if (r.missNote) res.notes.push(r.missNote);
        if (r.missCap != null) res.cap = Math.min(res.cap, r.missCap);
      }
    });
    return res;
  }

  function tokenLabel(t) {
    return TOKEN_LABELS[t] || t.replace(/^zz/, "");
  }

  function getMissingInfo(v) {
    var out = [];
    if (v.age == null) out.push("Yaş");
    if (v.sex == null) out.push("Cinsiyet");
    if (v.pregnant !== true && (v.sex === "female" || v.sex == null) && (v.age == null || (v.age >= 12 && v.age <= 55))) out.push("Gebelik olasılığı / beta-hCG");
    if (v.sbp == null && v.dbp == null) out.push("Tansiyon");
    if (v.spo2 == null) out.push("SpO2");
    if (v.hr == null) out.push("Nabız");
    if (v.rr == null) out.push("Solunum sayısı");
    if (v.temp == null) out.push("Ateş");
    if (v.gks == null) out.push("Bilinç / GKS");
    if (v.durationDays == null) out.push("Semptom süresi");
    return out.slice(0, 8);
  }

  function computeConfidence(results, tokens, flags) {
    if (!results || !results.length) return { level: "low", label: "Düşük (yeterli eşleşme yok)" };
    var top = results[0], second = results[1];
    var gap = second ? top.rawScore - second.rawScore : 99;
    var danger = flags && flags.flags && flags.flags.some(function (x) { return x.level === "danger"; });
    if (tokens.length < 2) return { level: "low", label: "Düşük (belirti az)" };
    if (top.score >= 65 && gap >= 8) return { level: "high", label: "Yüksek (yüksek uyum, net ayrım)", gap: Math.round(gap * 10) / 10 };
    if ((top.score >= 42 && (gap >= 4 || !second)) || (top.score >= 50 && danger)) return { level: "medium", label: "Orta (uyum var, ayırıcılar yakın)", gap: Math.round(gap * 10) / 10 };
    if (top.score >= 30) return { level: "low", label: "Düşük-orta (ek bilgiyle netleşir)", gap: Math.round(gap * 10) / 10 };
    return { level: "low", label: "Düşük (belirsiz; ek bilgi gerekli)", gap: Math.round(gap * 10) / 10 };
  }

  function buildFollowups(tokens, v, flags, results) {
    var t = {};
    tokens.forEach(function (x) { t[x] = 1; });
    var qs = [], seen = {};
    function add(q) { if (!seen[q] && qs.length < 4) { seen[q] = 1; qs.push(q); } }
    if (t.zzgogusagrisi) {
      add("Ağrı ani mi başladı; sırt, omuzlar arası veya çeneye yayılıyor mu?");
      if (!t.zzkolkbfarki) add("İki koldan tansiyon ölçüldü mü; iki kol arasında fark var mı?");
      add("EKG ve troponin alındı mı; ağrı eforla mı, dinlenmekle mi gelişiyor?");
    }
    if (t.zzbasagrisi || t.zzensesertligi || t.zzfotofobi) {
      add("Baş ağrısı ani/şimşek çakması gibi mi başladı; şiddeti 10 üzerinden kaç?");
      if (!t.zzensesertligi && !t.zzfotofobi) add("Ense sertliği, ateş veya ışık hassasiyeti eşlik ediyor mu?");
      if (v.pregnant) add("Gebelik haftası, tansiyon ve idrarda protein bakıldı mı?");
      if (t.zzkafatravmasi || t.zzantikoagulan || t.zzantiplatelet) add("Kafa travması sonrası ani mı; antikoagülan/antiplatelet kullanıyor mu?");
    }
    if (t.zzkarinagrisi) {
      if (v.pregnant !== true) add("Gebelik ihtimali var mı (beta-hCG); adet gecikmesi oldu mu?");
      add("Defans/rebound veya yaygın hassasiyet var mı; kusma/kanama eşlik ediyor mu?");
    }
    if (t.zzdispne || t.zzhirilti) {
      add("Oda havasında SpO₂ kaç, solunum sayısı ve konuşmakta güçlük var mı?");
      if (!t.zzgogusagrisi) add("Göğüs ağrısı, tek bacakta şişlik/immobilizasyon veya gebelik var mı?");
    }
    if (t.zzates || t.zzenfeksiyon) {
      add("Ateşin odağı (idrar, solunum, cilt, karın, kateter) ve süresi ne?");
      if (!t.zzdizuri && !t.zzoksuruk) add("İdrar yaparken yanma, öksürük/balgam veya ishal eşlik ediyor mu?");
    }
    if (t.zzdehidratasyon || t.zzgozyasiyok || t.zzagizkurulugu || t.zzidraraz || (v.age != null && v.age < 5)) {
      add("Çocuk ise kilo, son 8 saatte idrar sayısı, emme/oral alım ve fontanel/turgor nasıl?");
    }
    if (t.zztasikardi || t.zzsenkop || t.zzvertigo) {
      add("EKG'de ritim ve nabız düzenli mi; bayılma sırasında yaralanma veya göğüs ağrısı oldu mu?");
    }
    if (t.zznobet) add("Nöbet süresi, bilinç açılma süresi ve ateş/baş travması var mı?");
    if (!qs.length) add("Vital bulguları (TA, SpO₂, nabız, solunum, ateş, GKS), gebelik/alerji/ilaç kullanımı ve semptom süresini ekle.");
    return qs.slice(0, 4);
  }

  var CASE_INDEX = null;
  var CASE_DEMO = { eriskin: 1, cocuk: 1, bebek: 1, yasli: 1, ureme_cagi: 1, kadin: 1, erkek: 1, gebe: 1, yas_18_39: 1, yas_40_64: 1, yas_65_plus: 1 };
  function getCaseIndex() {
    var C = window.ACIL_TRIAGE_CASES;
    if (!C || !Array.isArray(C.cases) || !C.cases.length) return null;
    if (CASE_INDEX && CASE_INDEX.ref === C) return CASE_INDEX;
    var postings = {}, df = {}, n = C.cases.length;
    for (var i = 0; i < n; i++) {
      var c = C.cases[i];
      if (!c || c.length < 4) continue;
      var fs = String(c[3] || "").split(/\s+/).filter(function (x) { return x && !CASE_DEMO[x]; });
      var seen = {};
      for (var j = 0; j < fs.length; j++) {
        var f = fs[j];
        if (seen[f]) continue;
        seen[f] = 1;
        (postings[f] || (postings[f] = [])).push(i);
        df[f] = (df[f] || 0) + 1;
      }
    }
    var idf = {};
    Object.keys(df).forEach(function (f) { idf[f] = Math.log(1 + n / (df[f] + 0.5)); });
    var norms = new Float32Array(n);
    for (var k = 0; k < n; k++) {
      var cc = C.cases[k];
      var fstr = cc && cc[3] ? String(cc[3]).split(/\s+/) : [];
      var sn = {}, sum = 0;
      for (var q = 0; q < fstr.length; q++) {
        var ff = fstr[q];
        if (!ff || sn[ff] || CASE_DEMO[ff]) continue;
        sn[ff] = 1;
        var w = idf[ff] || 0;
        sum += w * w;
      }
      norms[k] = Math.sqrt(sum) || 1;
    }
    CASE_INDEX = { ref: C, C: C, cases: C.cases, postings: postings, idf: idf, n: n, norms: norms, recMap: null };
    return CASE_INDEX;
  }

  // Vaka tabanlı akıl yürütme: yayınlanmış güncel hasta profillerine benzerlik ile aday hastalıkları destekler.
  function applyCaseLayer(results, features, v, triageIdx) {
    var cidx = getCaseIndex();
    if (!cidx || !results) return;
    var qKeys = Object.keys(features || {}).filter(function (k) { return !!features[k] && !CASE_DEMO[k]; });
    if (!qKeys.length) return;
    var qWeights = {}, qNormSq = 0;
    qKeys.forEach(function (f) {
      var w = cidx.idf[f];
      if (!w) return;
      qWeights[f] = w;
      qNormSq += w * w;
    });
    if (qNormSq <= 0) return;
    var qNorm = Math.sqrt(qNormSq);
    var cand = {};
    Object.keys(qWeights).forEach(function (f) {
      var list = cidx.postings[f];
      if (!list) return;
      var w = qWeights[f];
      for (var i = 0; i < list.length; i++) {
        var ci = list[i];
        var o = cand[ci] || (cand[ci] = { m: 0, shared: 0, weight: 0 });
        o.m += w; o.shared += 1; o.weight += w;
      }
    });
    var qAge = v && v.age != null ? v.age : null;
    var qSex = v && v.sex === "male" ? 1 : v && v.sex === "female" ? 2 : 0;
    var bestByDisease = {};
    Object.keys(cand).forEach(function (ciStr) {
      var ci = +ciStr;
      var o = cand[ci];
      if (o.shared < 2 && o.weight < 3.0) return;
      if (o.weight < 2.2) return;
      var c = cidx.cases[ci];
      if (!c) return;
      var inter = o.m;
      var sim = 0.40 * (inter / qNorm) + 0.60 * (inter / (qNorm * cidx.norms[ci]));
      var cAge = c[1];
      if (qAge != null && cAge != null) {
        var ageDiff = Math.abs(qAge - cAge);
        if (ageDiff <= 8) sim += 0.05;
        else if (ageDiff <= 18) sim += 0.02;
        else if (ageDiff >= 45) sim -= 0.05;
      }
      var cSex = c[2] || 0;
      if (qSex && cSex && qSex !== cSex) sim *= 0.70;
      if (sim > 1.12) sim = 1.12;
      if (sim < 0.34) return;
      var didx = c[0];
      var arr = bestByDisease[didx] || (bestByDisease[didx] = []);
      arr.push({ ci: ci, sim: sim, shared: o.shared, weight: o.weight });
    });
    if (!Object.keys(bestByDisease).length) return;
    var resById = {};
    results.forEach(function (r) { resById[r.rec.d.id] = r; });
    if (!cidx.recMap && triageIdx) {
      cidx.recMap = {};
      triageIdx.forEach(function (rec) { cidx.recMap[rec.d.id] = rec; });
    }
    var C = cidx.C;
    Object.keys(bestByDisease).forEach(function (didxStr) {
      var didx = +didxStr;
      var did = C.diseaseIds[didx];
      if (!did) return;
      var r = resById[did];
      if (!r) {
        var rec = cidx.recMap && cidx.recMap[did];
        if (!rec) return;
        r = { rec: rec, score: 1, rawScore: 0, matched: [], matchedRatio: 0, all: false, notes: [] };
        results.push(r);
        resById[did] = r;
      }
      var arr = bestByDisease[didxStr];
      arr.sort(function (a, b) { return b.sim - a.sim || b.weight - a.weight; });
      var top3 = arr.slice(0, 3);
      var wsum = 1 + (top3[1] ? 0.5 : 0) + (top3[2] ? 0.25 : 0);
      var agg = 0;
      top3.forEach(function (x, i) { agg += x.sim * (i === 0 ? 1 : i === 1 ? 0.5 : 0.25); });
      agg /= wsum;
      var support = arr.filter(function (x) { return x.sim >= 0.48; }).length;
      if (!support && arr[0].sim >= 0.60) support = 1;
      if (!support) return;
      var boost = Math.round(Math.max(0, Math.min(1, (agg - 0.42) / 0.45)) * 12 + Math.min(4, Math.log(1 + support) * 2));
      if (boost <= 0) return;
      r.rawScore += boost;
      r.score = Math.max(1, Math.min(99, Math.round(r.rawScore)));
      var best = top3[0];
      var bc = cidx.cases[best.ci];
      var src = C.sources && C.sources[bc[4]] ? C.sources[bc[4]] : {};
      var summary = bc[5] ? String(bc[5]).slice(0, 150) : "";
      var note = "Vaka profili: " + support + " benzer yayınlanmış vaka" + (src.y ? " (ör. " + src.y + (src.p ? ", PMID " + src.p : "") + ")" : "") + " (+" + boost + ")";
      r.notes.push(note);
      r.caseEvidence = { count: support, bestSim: Math.round(top3[0].sim * 100) / 100, boost: boost, source: src, summary: summary };
    });
  }

  function analyze(rawText) {
    var v = parseVitals(rawText);
    var foldedRaw = fold(rawText);
    var neg = splitNegated(foldedRaw);
    var baseNorm = neg.positive ? normalize(neg.positive) : "";
    if (baseNorm && neg.positive) {
      var extraFuzzy = fuzzyAddTokens(neg.positive, baseNorm);
      if (extraFuzzy) baseNorm = (baseNorm + " " + extraFuzzy).trim();
    }
    var normText = baseNorm.replace(/\s+/g, " ").trim();
    var flags = detectRedFlags(rawText, v, normText, neg.positive || foldedRaw);
    var rawTokens = extractTokens(rawText, normText);
    var negativeLabels = [];
    (neg.negatives || []).forEach(function (cl) {
      var nt = normalize(cl);
      nt.split(/\s+/).forEach(function (tok) {
        if (tok.indexOf("zz") === 0) {
          var lab = tokenLabel(tok);
          if (negativeLabels.indexOf(lab) === -1) negativeLabels.push(lab);
        }
      });
    });
    var f = neg.positive || "";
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
    var features = buildFeatures(v, tokens, neg.positive || foldedRaw);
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
        var ruleCap = 99;
        var notes = [];
        var nameFold = fold(d.name);
        var pedDisease = d.cat === "pediatri" || /(cocuk|yenidogan|bebek|sut cocugu|krup|bronsiyolit|atesli nobet|invajinasyon|intususepsiyon|pilor stenozu|pediatrik)/.test(nameFold);
        if (v.age != null && v.age < 18 && pedDisease) score += 6;
        if (v.age != null && v.age >= 18 && pedDisease) { score -= 50; ruleCap = Math.min(ruleCap, 25); }
        if (v.pregnant && d.cat === "kadin_dogum") score += 6;
        if (d.cat === "kadin_dogum" && !v.pregnant && !tokens.some(function (t) { return /^zz(gebelik|dogum|dusuk)$/.test(t); })) score -= 18;
        if (v.sex === "male" && d.cat === "kadin_dogum") score -= 6;
        // Cinsiyete özgü hastalıklarda uyumsuz cinsiyet güçlü şekilde geri plana atılır
        if (v.sex === "male" && /^(over_torsiyonu|dismenore|ektopik_gebelik|dusuk_abortus|septik_abortus|preeklampsi|eklampsi|hellp|plasenta_previa|plasenta_ablasyonu|preterm_eylem|pprom|kord_prolapsusu|omuz_distosisi|postpartum_kanama|hiperemezis_grav|gebelikte_travma)$/.test(d.id)) {
          score -= 32; ruleCap = Math.min(ruleCap, 22); notes.push("Erkek hastada bu üreme/gebelik hastalığı beklenmez (−32)");
        }
        if (v.sex === "female" && /^(testis_torsiyonu|priapizm|epididimit|prostatit)$/.test(d.id)) {
          score -= 32; ruleCap = Math.min(ruleCap, 22); notes.push("Kadın hastada bu erkek ürogenital hastalığı beklenmez (−32)");
        }
        // triyaj önceliği
        if (d.urgent === "kirmizi") score += 4;
        else if (d.urgent === "sari") score += 1;
        // kırmızı bayrak varken sarı/yeşil ve panik/anksiyete ön tanıları geri plana at
        if (dangerContext) {
          if (d.urgent !== "kirmizi") score -= 8;
          if (/^(Panik Atak|Yaygın Anksiyete|Somatoform|Hiperventilasyon)/i.test(d.name)) score -= 10;
        }
        // ---- klinik uyumluluk kuralları: süre, zorunlu/çekirdek bulgular, tipik olmayan bulgular ----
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
        if (d.id === "aort_diseksiyonu" && has("zzgogusagrisi") && (has("zzsirtagrisi") || has("zzkolkbfarki"))) {
          score += 34; notes.push("Göğüs ağrısı + sırta yayılım / iki kol farkı aort diseksiyonunu destekliyor (+34)");
        }
        if (d.id === "svt" && !has("zztasikardi") && !features.vital_tasikardi && !/(svt|avnrt|avrt|supraventrikuler|supraventricular)/.test(f)) {
          score -= 20; ruleCap = Math.min(ruleCap, 60); notes.push("SVT için çarpıntı/taşikardi veya ritim kanıtı yok (−20)");
        }
        if (/menenjit|ensefalit/.test(d.id) && (has("zzensesertligi") || has("zzfotofobi")) && (has("zzates") || has("zzbasagrisi") || has("zzbilinc"))) {
          score += 30; notes.push("Ateş/baş ağrısı + ense sertliği / ışık hassasiyeti meningeal tutulumu destekliyor (+30)");
        }
        if (d.id === "notropenik_ates" && !/(notropeni|kemoterapi|immunsupres|immunsupres|bagisiklik|mutlak notrofil|wbc|beyaz kan|kanser|transplant)/.test(f)) {
          score -= 28; ruleCap = Math.min(ruleCap, 60); notes.push("Nötropeni/immünsüpresyon bağlamı yok (−28)");
        }
        var sr = applyStructuredRules(d.id, features, v);
        if (sr.delta) score += sr.delta;
        if (sr.cap != null) ruleCap = Math.min(ruleCap, sr.cap);
        if (sr.notes.length) sr.notes.forEach(function (n) { notes.push(n); });
        if (d.id === "akut_pyelonefrit" && has("zzates") && (has("zzdizuri") || has("zzidrarsikligi") || has("zzkarinagrisi"))) {
          score += 18; notes.push("Ateş + üriner semptomlar pyelonefriti destekliyor (+18)");
        }
        if ((d.id === "cocuk_dehidratasyonu" || d.id === "akut_gastroenterit") && (has("zzgozyasiyok") || has("zzagizkurulugu") || has("zzidraraz") || has("zzdehidratasyon"))) {
          score += 22; notes.push("Dehidratasyon bulguları (+22)");
        }
        if ((d.id === "sepsis" || d.id === "septik_sok") && flags.flags.some(function (x) { return /Sepsis/.test(x.title); })) {
          score += 14; notes.push("qSOFA/hipoperfüzyon sepsis değerlendirmesini destekliyor (+14)");
        }
        score = Math.min(score, ruleCap);
        var rawScore = score;
        var displayScore = Math.max(1, Math.min(99, Math.round(score)));
        var matchedRatio = matched.length / tokens.length;
        results.push({ rec: rec, score: displayScore, rawScore: rawScore, matched: matched, matchedRatio: matchedRatio, all: matched.length === tokens.length, notes: notes });
      });
    }
    applyCaseLayer(results, features, v, idx);
    results.sort(function (a, b) { return b.rawScore - a.rawScore || b.score - a.score || (b.matched.length - a.matched.length) || a.rec.d.name.localeCompare(b.rec.d.name, "tr"); });
    var top = results.slice(0, 8);
    var danger = flags.flags.filter(function (x) { return x.level === "danger"; });
    var tone = danger.length ? "danger" : (flags.warnings.length || (top[0] && top[0].rec.d.urgent === "kirmizi") ? "warn" : (top.length ? "ok" : "info"));
    var activeFlagTitles = top.slice(0, 3).filter(function (x) { return x.rec.d.urgent === "kirmizi"; }).map(function (x) { return x.rec.d.name; });
    var missing = getMissingInfo(v);
    var confidence = computeConfidence(top, tokens, flags);
    var followups = buildFollowups(tokens, v, flags, top);
    return { vitals: v, features: features, flags: flags, tokens: tokens, mainTokens: mainTokens, softTokens: softTokens, results: top, allCount: results.length, tone: tone, activeFlagTitles: activeFlagTitles, missing: missing, negatives: negativeLabels, confidence: confidence, followups: followups };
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
    if (v.pregnancyWeeks != null) out.push("Gebelik: " + v.pregnancyWeeks + ". hafta");
    if (v.durationLabel) out.push("Süre: " + v.durationLabel + (v.durationDays <= 7 ? " (akut)" : v.durationDays >= 30 ? " (kronik)" : ""));
    var labs = v.labs || {};
    if (labs.wbc != null) out.push("WBC: " + String(labs.wbc).replace(".", ",") + " bin/µL");
    if (labs.crp != null) out.push("CRP: " + String(labs.crp).replace(".", ",") + " mg/L");
    else if (labs.crpYuksek) out.push("CRP: yüksek");
    if (labs.kreatinin != null) out.push("Kreatinin: " + String(labs.kreatinin).replace(".", ",") + " mg/dL");
    if (labs.gfr != null) out.push("eGFR/CrCl: " + labs.gfr);
    if (labs.potasyum != null) out.push("K: " + String(labs.potasyum).replace(".", ",") + " mEq/L");
    if (labs.sodyum != null) out.push("Na: " + labs.sodyum + " mEq/L");
    if (labs.trombosit != null) out.push("Trombosit: " + labs.trombosit + " bin/µL");
    if (labs.hb != null) out.push("Hb: " + String(labs.hb).replace(".", ",") + " g/dL");
    if (labs.ph != null) out.push("pH: " + String(labs.ph).replace(".", ","));
    if (labs.paco2 != null) out.push("PaCO₂: " + labs.paco2 + " mmHg");
    if (labs.troponinYuksek) out.push("Troponin: yüksek");
    if (labs.dDimer != null) out.push("D-dimer: " + labs.dDimer);
    else if (labs.dDimerYuksek) out.push("D-dimer: yüksek");
    if (labs.lipazAmilaz != null) out.push("Lipaz/Amilaz: " + labs.lipazAmilaz);
    if (labs.keton) out.push("Keton: pozitif");
    var ecg = v.ecg || {};
    if (ecg.stElev) out.push("EKG: ST elevasyonu");
    if (ecg.stDep) out.push("EKG: ST depresyonu");
    if (ecg.af) out.push("EKG: AF / düzensiz ritim");
    if (ecg.wideQRS) out.push("EKG: geniş QRS");
    if (ecg.uzunQT) out.push("EKG: uzun QT");
    var ctxLabels = { antikoagulan: "Antikoagülan kullanımı", antiplatelet: "Antiplatelet kullanımı", immunsupresyon: "İmmünsüpresyon", kbh: "KBH / diyaliz", kalp_yetmezligi: "Kalp yetmezliği", koah: "KOAH", astim: "Astım", diyabet: "Diyabet", hipertansiyon: "Hipertansiyon", notropeni: "Nötropeni", malignite: "Malignite", sigara: "Sigara", alkol: "Alkol", travma: "Travma" };
    (v.context || []).forEach(function (c) { if (ctxLabels[c]) out.push(ctxLabels[c]); });
    return out;
  }

  function renderResult(rawText, res) {
    var out = $("#triageResult");
    if (!out) return;
    var v = res.vitals;
    var vit = renderVitalChips(v);
    var html = "";
    if (!res.tokens.length && !vit.length && !res.flags.flags.length && !(res.negatives && res.negatives.length)) {
      out.innerHTML = '<div class="triage-empty">Hasta bilgisini yazın (yaş, cinsiyet, şikâyet, vital bulgular) veya örneklerden birini seçin.</div>';
      return;
    }
    var toneClass = res.tone === "danger" ? "tone-danger" : res.tone === "warn" ? "tone-warn" : res.tone === "ok" ? "tone-ok" : "tone-info";
    var triageLabel = res.tone === "danger" ? "KIRMIZI ÖNCELİK — acil değerlendirme" : res.tone === "warn" ? "SARI ÖNCELİK — yakın değerlendirme" : "YEŞİL / düşük öncelik — hekim değerlendirmesi yine de gerekli";
    html += '<div class="triage-summary ' + toneClass + '">' +
      '<div class="triage-summary-head"><span class="triage-badge">Ön triyaj</span><strong>' + esc(triageLabel) + "</strong></div>" +
      '<p class="triage-disclaimer">Bu ekran bir tanı aracı değil, yazdığınız bilgilerden çıkarılan ön değerlendirme ve hatırlatmadır. Kesin değerlendirme hekim muayenesi, vital bulgular, EKG/lab/görüntüleme ve kurum protokolüyle yapılır.</p>' +
      (vit.length ? '<div class="triage-chips"><span class="triage-chips-label">Çıkarılan bilgiler:</span>' + vit.map(function (x) { return '<span class="t-chip">' + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      (res.negatives && res.negatives.length ? '<div class="triage-chips triage-negatives"><span class="triage-chips-label">Olumsuz / yok sayılan belirtiler:</span>' + res.negatives.map(function (x) { return '<span class="t-chip neg">' + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      (res.missing && res.missing.length ? '<div class="triage-chips triage-missing"><span class="triage-chips-label">Eksik bilgiler (eklemek doğruluğu artırır):</span>' + res.missing.map(function (x) { return '<span class="t-chip warn">' + esc(x) + "</span>"; }).join("") + "</div>" : "") +
      (res.confidence ? '<div class="triage-confidence conf-' + esc(res.confidence.level) + '"><span class="triage-chips-label">Kanıt gücü:</span> ' + esc(res.confidence.label) + "</div>" : "") +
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
          '<div class="triage-item-head"><span class="triage-rank">' + (i + 1) + '</span><div class="triage-item-title"><a href="' + esc(d.href) + '">' + esc(d.name) + '</a><span class="urgent ' + urgentClass(d.urgent) + '">' + badgename(d.urgent) + '</span><span class="triage-cat">' + esc(item.rec.d.cat || "") + '</span>' + (d.freq != null ? '<span class="triage-freq freq-' + d.freq + '" title="Acil başvuruda görülme sıklığı (pratik sıralama)">' + esc(FREQ_LABEL[d.freq] || "") + '</span>' : "") + '</div><span class="triage-score">' + item.score + '<small>/100 uyum skoru</small></span></div>' +
          '<div class="triage-bar"><span style="width:' + item.score + '%"></span></div>' +
          '<div class="triage-matchline"><strong>Eşleşen:</strong> ' + ((mainMatched.length || softMatched.length) ? mainMatched.concat(softMatched).map(function (x) { return '<span class="t-chip ok">' + esc(x) + "</span>"; }).join("") : "—") + "</div>" +
          (item.notes && item.notes.length ? '<div class="triage-notes">' + item.notes.map(function (n) { return '<span class="triage-note' + (/uyumsuz|−\d/.test(n) ? " is-warn" : "") + '">' + esc(n) + "</span>"; }).join("") + "</div>" : "") +
          (item.caseEvidence ? '<div class="triage-case-evidence"><strong>Vaka profili eşleşmesi:</strong> ' + item.caseEvidence.count + ' benzer yayınlanmış vaka' + (item.caseEvidence.summary ? ' · örnek: ' + esc(item.caseEvidence.summary) : "") + (item.caseEvidence.source && item.caseEvidence.source.u ? ' <a href="' + esc(item.caseEvidence.source.u) + '" target="_blank" rel="noopener">Kaynak' + (item.caseEvidence.source.p ? " (PMID " + esc(item.caseEvidence.source.p) + ")" : "") + "</a>" : "") + "</div>" : "") +
          (d.redflag ? '<div class="triage-redflag"><strong>Kırmızı bayrak:</strong> ' + esc(String(d.redflag).replace(/\*\*/g, "")) + " <a href=\"" + esc(d.href) + "\">Sayfayı aç →</a></div>" : '<div class="triage-open"><a href="' + esc(d.href) + '">Hastalık sayfasını aç →</a></div>') +
          "</li>";
      });
      html += "</ol>";
      html += '<p class="triage-footnote">Eşleşme puanı; yazdığınız ifadelerin hastalık sayfasındaki klinik/ayırıcı/lab içerikleriyle örtüşmesine ve acilde görülme sıklığına (Türkiye acil pratiği için pratik sıklık sıralaması) dayanır. Sıralama kesin tanı olasılığı değildir; vital bulgular ve hekim muayenesi her zaman önceliklidir.</p>';
    } else {
      html += '<div class="triage-empty">Yazdığınız bilgilerden eşleşen bir hastalık bulunamadı. Belirtileri daha açık yazabilir veya <a href="arama.html">tüm acillerde arama</a> yapabilirsin. Kırmızı bayrak varsa acil değerlendirmeyi geciktirme.</div>';
    }
    if (res.followups && res.followups.length) {
      html += '<div class="triage-followups"><h2>🔎 Netleştirmek için sorulacaklar</h2><ul>' +
        res.followups.map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") +
        '</ul><p class="triage-followups-note">Yanıtları hasta bilgisine ekleyip tekrar değerlendirin; bu bilgiler sıralamayı belirgin değiştirebilir.</p></div>';
    }
    out.innerHTML = html;
    out.dataset.lastText = rawText;
    out.dataset.lastSummary = buildSummary(rawText, res);
  }

  function buildSummary(rawText, res) {
    var lines = ["ACİL ÖN DEĞERLENDİRME NOTU", "Tarih: " + new Date().toLocaleString("tr-TR")];
    var vit = renderVitalChips(res.vitals);
    if (vit.length) lines.push("Çıkarılan bilgiler: " + vit.join(", "));
    if (res.negatives && res.negatives.length) lines.push("Olumsuz / yok sayılan belirtiler: " + res.negatives.join(", "));
    if (res.missing && res.missing.length) lines.push("Eksik bilgiler: " + res.missing.join(", "));
    if (res.confidence) lines.push("Kanıt gücü: " + res.confidence.label);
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
        if (x.caseEvidence) lines.push("   Vaka profili: " + x.caseEvidence.count + " benzer yayınlanmış vaka" + (x.caseEvidence.summary ? " — " + x.caseEvidence.summary : "") + (x.caseEvidence.source && x.caseEvidence.source.u ? " (" + x.caseEvidence.source.u + ")" : ""));
      });
    }
    if (res.followups && res.followups.length) {
      lines.push("", "Netleştirmek için sorulacaklar:");
      res.followups.forEach(function (q) { lines.push("- " + q); });
    }
    lines.push("", "Not: Bu ön değerlendirme tanı koydurmaz; hekim muayenesi ve klinik karar esastır.");
    return lines.join("\n");
  }

  function renderAiHtml(text) {
    return esc(String(text || ""))
      .replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>")
      .replace(/^#{1,6}\s*(.+)$/gm, "<b>$1</b>")
      .replace(/\r?\n/g, "<br>");
  }
  function fileToResizedDataUrl(file, maxDim) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var objectUrl = URL.createObjectURL(file);
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(w * scale));
          canvas.height = Math.max(1, Math.round(h * scale));
          var ctx = canvas.getContext("2d");
          if (!ctx) throw new Error("Canvas desteklenmiyor");
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var q = 0.86;
          var dataUrl = canvas.toDataURL("image/jpeg", q);
          while (dataUrl.length > 3000000 && q > 0.5) { q -= 0.1; dataUrl = canvas.toDataURL("image/jpeg", q); }
          try { URL.revokeObjectURL(objectUrl); } catch (e) {}
          resolve({ dataUrl: dataUrl, mime: "image/jpeg", b64: dataUrl.split(",")[1] || "" });
        } catch (err) { reject(err); }
      };
      img.onerror = function () { try { URL.revokeObjectURL(objectUrl); } catch (e) {} reject(new Error("Görsel açılamadı")); };
      img.src = objectUrl;
    });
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
    var aiBtn = $("#triageAiBtn");
    var photoAiBtn = $("#triagePhotoAiBtn");
    var aiConsent = $("#triageAiConsent");
    var aiResultEl = $("#triageAiResult");
    var aiUrl = String(window.ACIL_AI_URL || "https://acil-bot.burakalp61-bc0.workers.dev").replace(/\/$/, "");
    var chips = $$(".triage-example");
    var timer = null;

    function setAiStatus(html, cls) {
      if (!aiResultEl) return;
      aiResultEl.hidden = false;
      aiResultEl.className = "triage-ai-result" + (cls ? " " + cls : "");
      aiResultEl.innerHTML = html;
    }
    function clearAi() {
      if (!aiResultEl) return;
      aiResultEl.hidden = true;
      aiResultEl.className = "triage-ai-result";
      aiResultEl.innerHTML = "";
    }

    function renderPhotos() {
      if (!photoList) return;
      if (!photos.length) { photoList.innerHTML = ""; if (photoNote) photoNote.hidden = true; if (photoAiBtn) photoAiBtn.hidden = true; return; }
      if (photoNote) photoNote.hidden = false;
      if (photoAiBtn) photoAiBtn.hidden = false;
      photoList.innerHTML = photos.map(function (p, i) {
        return '<div class="photo-item" data-i="' + i + '"><img src="' + esc(p.url) + '" alt="Eklenen fotoğraf ' + (i + 1) + '"><div class="photo-meta"><select data-photo-type="' + i + '"><option value="other">Tür seç…</option>' + ["EKG", "Döküntü / yara", "Röntgen / USG / BT", "Lab / reçete", "Diğer"].map(function (t) { return '<option value="' + t + '"' + (p.type === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select><button type="button" class="photo-remove" data-remove="' + i + '" aria-label="Fotoğrafı kaldır">×</button></div></div>';
      }).join("");
    }
    var pasteSeq = 0;
    function addPhotoFiles(files, source) {
      var added = 0;
      Array.prototype.forEach.call(files || [], function (file) {
        if (!file || !/^image\//.test(file.type || "")) return;
        var ext = String(file.type || "image/png").split("/")[1] || "png";
        ext = ext.replace("jpeg", "jpg").replace(/[^a-z0-9]/gi, "") || "png";
        var name = (source === "yapistirilan" || !file.name)
          ? ((source || "foto") + "-" + (++pasteSeq) + "." + ext)
          : file.name;
        photos.push({ name: name, url: URL.createObjectURL(file), file: file, type: "other" });
        added++;
      });
      if (added) renderPhotos();
    }
    if (photoBtn && fileInput) photoBtn.addEventListener("click", function () { fileInput.click(); });
    if (fileInput) fileInput.addEventListener("change", function () {
      addPhotoFiles(fileInput.files, "foto");
      fileInput.value = "";
    });
    // Panodan (Ctrl+V / sağ tık → Yapıştır) görsel ekleme
    document.addEventListener("paste", function (e) {
      var cd = e.clipboardData || window.clipboardData;
      if (!cd) return;
      var files = [];
      if (cd.items && cd.items.length) {
        for (var i = 0; i < cd.items.length; i++) {
          var it = cd.items[i];
          if (!it || it.kind !== "file" || !/^image\//.test(it.type || "")) continue;
          var f = null;
          try { f = it.getAsFile(); } catch (err) { f = null; }
          if (f) files.push(f);
        }
      }
      if (!files.length && cd.files && cd.files.length) {
        for (var j = 0; j < cd.files.length; j++) {
          var f2 = cd.files[j];
          if (f2 && /^image\//.test(f2.type || "")) files.push(f2);
        }
      }
      if (!files.length) return;
      e.preventDefault();
      addPhotoFiles(files, "yapistirilan");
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
    // Kompakt triyaj korpusu (window.ACIL_TRIAGE_DATA) değerlendirme anında gerekirse getirilir.
    function ensureData(cb) {
      if (window.ACIL_TRIAGE_DATA || window.ACIL_DATA) return cb();
      if (!window.ACIL_LAZY) return cb();
      if (!dataWaiting) {
        dataWaiting = true;
        if (resultEl) resultEl.innerHTML = '<div class="triage-empty">Triyaj verileri yükleniyor…</div>';
      }
      window.ACIL_LAZY.load("assets/acil-triage-data.js").then(function () {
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
      if (!window.ACIL_TRIAGE_DATA && !window.ACIL_DATA) {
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
      input.value = ""; photos.forEach(function (p) { try { URL.revokeObjectURL(p.url); } catch (e) {} }); photos = []; renderPhotos(); clearAi();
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
    if (aiBtn) aiBtn.addEventListener("click", function () {
      if (!aiConsent || !aiConsent.checked) return setAiStatus('<div class="ai-error">AI kullanmak için önce onay kutusunu işaretle. Onay vermeden hasta bilgisi cihazdan çıkmaz.</div>', "is-warn");
      var raw = (input.value || "").trim();
      if (!raw) return setAiStatus('<div class="ai-error">Önce hasta bilgisini yaz.</div>', "is-warn");
      function cropTxt(s, n) { s = String(s == null ? "" : s).replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; }
      var localCtx = null;
      try {
        var lr = analyze(raw);
        localCtx = {
          yasCinsiyetGebelik: renderVitalChips(lr.vitals),
          belirtiler: (lr.tokens || []).map(tokenLabel),
          olumsuzBelirtiler: lr.negatives || [],
          eksikBilgiler: lr.missing || [],
          lokalBayraklar: (lr.flags.flags || []).concat(lr.flags.warnings || []).map(function (f) { return f.level + ": " + f.title + " — " + cropTxt(f.detail, 160); }),
          lokalAdaylar: (lr.results || []).slice(0, 4).map(function (item) {
            var rr = item.rec || {}, dd = rr.d || {}, ff = rr.fields || {};
            return { id: dd.id, name: dd.name, skor: item.score, eslesen: (item.matched || []).slice(0, 8).map(tokenLabel), aciliyet: dd.urgent, redflag: cropTxt(dd.redflag, 180), klinik: cropTxt(ff.klinik, 200), lab: cropTxt(ff.lab, 140), kriter: cropTxt(ff.kriter, 140), vakaProfili: item.caseEvidence ? { adet: item.caseEvidence.count, ornek: cropTxt(item.caseEvidence.summary, 150), kaynak: (item.caseEvidence.source && (item.caseEvidence.source.p || item.caseEvidence.source.u)) || "" } : null };
          })
        };
      } catch (e) {}
      var original = aiBtn.textContent;
      aiBtn.disabled = true;
      aiBtn.textContent = "AI düşünüyor…";
      setAiStatus('<div class="ai-loading">AI; yaş, vital bulgular, belirtiler, olumsuzlar ve aday hastalıkları birlikte değerlendiriyor… (10–25 sn)</div>', "");
      fetch(aiUrl + "/triage-ai", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: raw, context: localCtx ? JSON.stringify(localCtx) : "" })
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j || {} }; }, function () { return { ok: false, status: r.status, json: {} }; });
      }).then(function (out) {
        var j = out.json || {};
        if (!out.ok || !j.ok) {
          var msg = "AI şu an yanıt veremedi; yerel değerlendirme geçerli.";
          if (j.error === "rate_limit") msg = "AI limiti doldu (" + esc(j.reason || "limit") + "); lütfen biraz sonra dene. Yerel değerlendirme geçerli.";
          else if (j.error === "origin_not_allowed") msg = "Bu adres AI sunucusuna erişemiyor (origin izni yok).";
          else if (j.error === "ai_disabled") msg = "AI şu an kapalı; yerel değerlendirme geçerli.";
          return setAiStatus('<div class="ai-error">' + msg + '</div>', "is-warn");
        }
        var aiList = function (title, items, cls) {
          if (!items || !items.length) return "";
          return '<div class="ai-block' + (cls ? " " + cls : "") + '"><strong>' + title + '</strong><ul>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join("") + '</ul></div>';
        };
        var html = '<div class="ai-panel-head"><strong>🧠 AI bütüncül klinik değerlendirme</strong><span class="ai-cache">' + (j.cached ? "önbellekten" : "yeni yanıt") + (j.model ? " · " + esc(j.model) : "") + '</span></div>';
        html += '<p class="ai-note">AI; yaş, cinsiyet, gebelik, vital bulgular, belirti kombinasyonları, tetkikler ve yerel aday hastalık verilerini birlikte değerlendirir. Tanı koymaz, doz/tedavi talimatı vermez; hekim değerlendirmesinin yerine geçmez.</p>';
        if (j.aiOzet) html += '<div class="ai-block ai-holistic-summary"><strong>Klinik özet:</strong> ' + esc(j.aiOzet) + '</div>';
        html += aiList("📋 Olası ön tanılar ve gerekçeler", j.aiAyirici, "ai-holistic-diff");
        html += aiList("🚨 Acil eylem / yönlendirme", j.aiAcilEylemler, "ai-redflags");
        html += aiList("🧪 Önerilen tetkik / order", j.aiEkTetkikler);
        var mergedRed = [];
        (j.aiKirmiziBayraklar || []).concat(j.redFlags || []).forEach(function (x) { if (x && mergedRed.indexOf(x) === -1) mergedRed.push(x); });
        html += aiList("🚩 Kırmızı uyarılar", mergedRed, "ai-redflags");
        var mergedMiss = [];
        (j.aiEksikler || []).concat(j.missingInfo || []).forEach(function (x) { if (x && mergedMiss.indexOf(x) === -1) mergedMiss.push(x); });
        if (mergedMiss.length) html += '<div class="ai-block"><strong>Eksik bilgiler:</strong> ' + mergedMiss.map(function (x) { return '<span class="t-chip warn">' + esc(x) + '</span>'; }).join(" ") + '</div>';
        var mergedQ = [];
        (j.aiSorular || []).concat(j.questions || []).forEach(function (x) { if (x && mergedQ.indexOf(x) === -1) mergedQ.push(x); });
        html += aiList("❓ Netleştirici sorular", mergedQ.slice(0, 8));
        if (j.normalizedText) html += '<details class="ai-structured"><summary>AI’nın yapılandırdığı hasta metni</summary><div class="ai-block"><p>' + renderAiHtml(j.normalizedText) + '</p>' + (j.negatives && j.negatives.length ? '<div><strong>Olumsuz belirtiler:</strong> ' + j.negatives.map(function (x) { return '<span class="t-chip neg">' + esc(x) + '</span>'; }).join(" ") + '</div>' : '') + '</div></details>';
        setAiStatus(html, "is-ok");
        var combined = raw + (j.normalizedText ? " " + j.normalizedText : "");
        try { renderResult(raw, analyze(combined)); } catch (e) {}
      }).catch(function () {
        setAiStatus('<div class="ai-error">AI sunucusuna ulaşılamadı (çevrimdışı olabilirsin); yerel değerlendirme geçerli.</div>', "is-warn");
      }).then(function () {
        aiBtn.disabled = false;
        aiBtn.textContent = original;
      });
    });
    if (photoAiBtn) photoAiBtn.addEventListener("click", function () {
      if (!aiConsent || !aiConsent.checked) return setAiStatus('<div class="ai-error">Görsel AI analizi için önce onay kutusunu işaretle. Onay vermeden fotoğraf cihazdan çıkmaz.</div>', "is-warn");
      if (!photos.length) return setAiStatus('<div class="ai-error">Önce bir fotoğraf ekle.</div>', "is-warn");
      var p = photos[0];
      if (!p.file) return setAiStatus('<div class="ai-error">Fotoğraf dosyası okunamadı; kaldırıp tekrar ekle.</div>', "is-warn");
      var original = photoAiBtn.textContent;
      photoAiBtn.disabled = true;
      photoAiBtn.textContent = "Görsel inceleniyor…";
      setAiStatus('<div class="ai-loading">Fotoğraf küçültülüp Cloudflare Worker üzerinden görsel modele gönderiliyor… (10-20 sn)</div>', "");
      fileToResizedDataUrl(p.file, 1400).then(function (img) {
        var note = (p.type && p.type !== "other" ? "Görsel türü: " + p.type + ". " : "") + ((input.value || "").trim().slice(0, 300));
        return fetch(aiUrl + "/triage-vision", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ imageBase64: img.b64, mime: img.mime, note: note })
        });
      }).then(function (r) {
        return r.json().then(function (j) { return { ok: r.ok, status: r.status, json: j || {} }; }, function () { return { ok: false, status: r.status, json: {} }; });
      }).then(function (out) {
        var j = out.json || {};
        if (!out.ok || !j.ok) {
          var msg = "Görsel AI analizi yapılamadı; yerel değerlendirme geçerli.";
          if (j.error === "rate_limit") msg = "Görsel AI limiti doldu (" + esc(j.reason || "limit") + "); biraz sonra tekrar dene.";
          else if (j.error === "ai_disabled") msg = "Görsel AI şu an kapalı.";
          return setAiStatus('<div class="ai-error">' + msg + '</div>', "is-warn");
        }
        var html = '<div class="ai-panel-head"><strong>🖼️ Görsel / EKG AI ön değerlendirmesi</strong><span class="ai-cache">' + esc(j.model || "") + '</span></div>';
        html += '<p class="ai-note">Model ön izlenimidir; hekim değerlendirmesi, orijinal 12 derivasyon EKG ve gerekirse tekrar çekim zorunludur. Görsel yalnızca bu istekle sunucuya gönderildi, sitede saklanmaz.</p>';
        html += '<div class="ai-output">' + renderAiHtml(j.raw || "") + '</div>';
        setAiStatus(html, "is-ok");
      }).catch(function () {
        setAiStatus('<div class="ai-error">Görsel AI sunucusuna ulaşılamadı (çevrimdışı olabilirsin) veya görsel işlenemedi.</div>', "is-warn");
      }).then(function () {
        photoAiBtn.disabled = false;
        photoAiBtn.textContent = original;
      });
    });
    renderPhotos();
    run();
    if (window.ACIL_LAZY && !window.ACIL_TRIAGE_DATA && !window.ACIL_DATA) window.ACIL_LAZY.idle(function () {
      if (!window.ACIL_TRIAGE_DATA && !window.ACIL_DATA) window.ACIL_LAZY.load("assets/acil-triage-data.js").catch(function () {});
    }, 1500);
  }

  window.ACIL_TRIAGE = { analyze: analyze, parseVitals: parseVitals, detectRedFlags: detectRedFlags };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initTriage);
  else initTriage();
})();

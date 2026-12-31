/* Acil Hekimliği — tema ve genel arama */
(function () {
  "use strict";

  var docEl = document.documentElement;
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // ------------------------------------------------------------------ tema
  function applyTheme(theme) {
    if (theme === "dark") docEl.dataset.theme = "dark";
    else delete docEl.dataset.theme;
    var btn = $("#themeToggle");
    if (btn) {
      var dark = docEl.dataset.theme === "dark";
      btn.textContent = dark ? "☀" : "🌙";
      btn.title = dark ? "Açık temaya geç" : "Koyu temaya geç";
      btn.setAttribute("aria-label", btn.title);
    }
  }
  applyTheme(docEl.dataset.theme === "dark" ? "dark" : "light");
  var themeBtn = $("#themeToggle");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = docEl.dataset.theme === "dark" ? "light" : "dark";
      try { localStorage.setItem("acil-theme", next); } catch (e) {}
      applyTheme(next);
    });
  }

  // ------------------------------------------------------------------ arama
  function fold(s) {
    return String(s == null ? "" : s)
      .toLocaleLowerCase("tr")
      .replace(/[çğıöşüâîû]/g, function (c) {
        return ({ "ç": "c", "ğ": "g", "ı": "i", "ö": "o", "ş": "s", "ü": "u", "â": "a", "î": "i", "û": "u" }[c] || c);
      });
  }

  // ---- eş anlamlılar: eş anlamlı / farklı yazım / halk adı aynı ortak terime çevrilir ----
  // Metin önce fold() ile küçük harfe ve Türkçe karaktersiz hale getirilir.
  var SYN_RULES = [
    // nefes / solunum
    [/\bnefes\s+darlig\w*/g, "zzdispne"],
    [/\bnefes\s+alam\w*/g, "zzdispne"],
    [/\bsolunum\s+sikinti\w*/g, "zzdispne"],
    [/\bsoluk\s+darlig\w*/g, "zzdispne"],
    [/\bhava\s+aclig\w*/g, "zzdispne"],
    [/\b(?:dispne|dispnea|dyspnea|dyspnoea|dyspne)\w*/g, "zzdispne"],
    [/\b(?:solunum|respiratuar|respiratory)\s+yetmezlig\w*/g, "zzsolunumyetmezligi"],
    [/\bnefes\s+yetmezlig\w*/g, "zzsolunumyetmezligi"],
    [/\b(?:hirilti|hisilti|hisilti|wheez)\w*/g, "zzhirilti"],
    [/\boksur\w*|\bcough\w*/g, "zzoksuruk"],
    [/\bbalgam\w*|\bsputum\w*/g, "zzbalgam"],
    // dolaşım
    [/\bkalp\s+yetmezlig\w*|\bkalp\s+yetersizlig\w*|\bkalp\s+yetmezligi|\bheart\s+failure\w*/g, "zzkalpyetmezligi"],
    [/\bkalp\s+krizi\b|\bkalp\s+krizi\w*/g, "kalp zzatak"],
    [/\b(?:tasikardi|tahikardi|tachycardi)\w*|\bcarpinti\w*|\bhizli\s+kalp\s+atis\w*|\bhizli\s+nabiz\w*/g, "zztasikardi"],
    [/\b(?:bradikardi|bradycardi)\w*|\byavas\s+kalp\s+atis\w*|\byavas\s+nabiz\w*/g, "zzbradikardi"],
    [/\b(?:hipotansiyon|hipotansif|hypotens)\w*|\bdusuk\s+tansiyon\w*|\btansiyon\s+dusuk\w*|\btansiyon\s+dusmesi|\bkan\s+basinci\s+dusuk\w*/g, "zzhipotansiyon"],
    [/\b(?:hipertansiyon|hipertansif|hypertens)\w*|\byuksek\s+tansiyon\w*|\btansiyon\s+yuksek\w*|\bkan\s+basinci\s+yuksek\w*/g, "zzhipertansiyon"],
    [/\btansiyon\w*/g, "zztansiyon"],
    [/\b(?:hipoglisemi|hypoglycem)\w*|\bseker\s+dusmesi|\bseker\s+dusuk\w*|\bkan\s+seker\w*\s+dusuk\w*|\bdusuk\s+kan\s+sekeri\w*/g, "zzhipoglisemi"],
    [/\b(?:hiperglisemi|hyperglycem)\w*|\bseker\s+yuksek\w*|\byuksek\s+kan\s+sekeri\w*|\byuksek\s+seker\w*/g, "zzhiperglisemi"],
    [/\b(?:kanama|kanamasi|bleeding|hemorrhag|haemorrhag|hemoraji)\w*/g, "zzkanama"],
    [/\b(?:sok|shock)\w*/g, "zzsok"],
    // ateş, ağrı, sistemik
    [/\bates\w*|\bfever\w*|\byuksek\s+ates\w*/g, "zzates"],
    [/\b(?:karin|karni|karn)\s+agri\w*|\bmide\s+agri\w*|\babdominal\s+pain\w*|\bbelly\s+pain\w*/g, "zzkarinagrisi"],
    [/\bbas\s+agri\w*|\bheadache\w*|\bsefalji\w*/g, "zzbasagrisi"],
    [/\bgogus\s+agri\w*|\bgogus\s+sikis\w*|\bchest\s+pain\w*|\bprekordiyal\s+agri\w*/g, "zzgogusagrisi"],
    [/\bbogaz\s+agri\w*|\bthroat\s+pain\w*/g, "zzbogazagrisi"],
    [/\b(?:kanli\s+kusma\w*|hematemez\w*)\b/g, "zzkusma zzkanama"],
    [/\b(?:siyah\s+diski|melena|kanli\s+ishal\w*|hematokezya|makattan\s+kanama\w*)\b/g, "zzkanama"],
    [/\bbulanti\w*|\bnausea\w*/g, "zzbulanti"],
    [/\bkus\w*|\bvomit\w*|\bistifra\w*/g, "zzkusma"],
    [/\bishal\w*|\bdiarrh\w*|\bdiare\w*/g, "zzishal"],
    [/\b(?:kabizlik|kabiz)\w*|\bconstipat\w*/g, "zzkabizlik"],
    [/\b(?:halsizlik|halsiz|yorgunluk|yorgun|kirginlik|kirgin|bitkinlik|bitkin|fatigue|asteni)\w*/g, "zzhalsizlik"],
    [/\b(?:titreme|titriyor|titremesi|tremor)\w*/g, "zztitreme"],
    [/\b(?:terleme|terliyor|terlemesi|diaphoresis|sweating)\w*/g, "zzterleme"],
    [/\b(?:sislik|sisme|odem|odemi|odeme|oedema|swelling|swollen)\w*/g, "zzsislik"],
    [/\b(?:kizariklik|eritem|erythema|eritema)\w*/g, "zzkizariklik"],
    [/\b(?:dokuntu|rash)\w*/g, "zzdokuntu"],
    [/\b(?:kasinti|kasinma|pruritus|itching)\w*/g, "zzkasinti"],
    [/\b(?:kas\s+agri\w*|kaslar\w*\s+agri\w*|miyalji|myalgia|muscle\s+pain)\w*/g, "zzkasagrisi"],
    [/\b(?:eklem\s+agri\w*|eklemlerde\s+agri\w*|artralji|arthralgia|joint\s+pain)\w*/g, "zzeklemagrisi"],
    [/\b(?:(?:alt\s+)?bel\s+agri\w*|lumbago|low\s+back\s+pain)\w*/g, "zzbelagrisi"],
    [/\b(?:boyun\s+agri\w*|neck\s+pain)\w*/g, "zzboyunagrisi"],
    [/\b(?:dis\s+agri\w*|disagri\w*|toothache|tooth\s+pain|dental\s+pain)\w*/g, "zzdisagrisi"],
    [/\b(?:kulak\s+agri\w*|otalji|otalgia|ear\s+pain|earache)\w*/g, "zzkulakagrisi"],
    [/\b(?:isitme\s+kaybi|isitme\s+azalma\w*|hearing\s+loss)\w*/g, "zzishitmekaybi"],
    [/\b(?:kilo\s+ kaybi|kilo\s+kaybi|weight\s+loss)\w*/g, "zzkilokaybi"],
    [/\b(?:goz\s+agri\w*|gozde\s+agri\w*|eye\s+pain|okuler\s+agri)\w*/g, "zzgozagrisi"],
    [/\b(?:kirmizi\s+goz|gozde\s+kizariklik|red\s+eye|conjunctival\s+injection)\w*/g, "zzkirmizigoz"],
    [/\b(?:yutma\s+guclugu|yutkunma\s+guclugu|yutamama|disfaji|dysphagia|odynophagia)\w*/g, "zzyutmaguclugu"],
    [/\b(?:ses\s+kisiklig\w*|ses\s+kalinlig\w*|disfoni|hoarseness|dysphonia)\w*/g, "zzseskisikligi"],
    [/\b(?:burun\s+akinti\w*|burun\s+akmasi|rinore|rhinorrhea|runny\s+nose)\w*/g, "zzburunakmasi"],
    [/\b(?:pelvik\s+agri\w*|pelvis\s+agri\w*|pelvic\s+pain)\w*/g, "zzpelvikagri"],
    [/\b(?:halusinasyon\w*|varsan[il]\w*|hallucinat\w*)\w*/g, "zzhalusinasyon"],
    [/\b(?:hemat[uü]ri\w*|hematuri\w*|hematuria|idrarda\s+kan)\w*/g, "zzhematuri"],
    [/\b(?:kasilma|kasilmasi|spazm|konvulsiyon|convulsion)\w*/g, "zzkasilma"],
    // nöroloji / psikiyatri
    [/\b(?:felc|felci|inme|inmesi|stroke|hemiparez|hemiplej|hemipleji)\w*|\byuz\s+kaymasi|\bbeyin\s+krizi/g, "zzinme"],
    [/\b(?:yuz\s+kaymasi|yuz\s+felci|yuzde\s+kayma|kol(?:da)?\s+gucsuzlug\w*|bacak(?:ta)?\s+gucsuzlug\w*|konusma\s+bozuklug\w*|konusamama|afazi\w*|dizartri\w*|hemiparez\w*|uyusma|karincalanma)\b/g, "zzinme"],
    [/\b(?:uykuya\s+egilim\w*|uykulu\w*|letarj\w*|stupor|sopor)\b/g, "zzbilinc"],
    [/\b(?:gorme\s+bulaniklig\w*|gorme\s+kaybi|gorme\s+bozuklug\w*|bulanik\s+gorme|double\s+vision|diplopi)\b/g, "zzgorme"],
    [/\b(?:nobet|seizure|epilepsi|epileptik|havale|sara)\w*/g, "zznobet"],
    [/\b(?:ense\s+sertlig\w*|ense\s+rijid\w*|nukal\s+rijid\w*|meningismus)\b/g, "zzensesertligi"],
    [/\b(?:isiga\s+bakam\w*|isik\s+hassasiyet\w*|isikta\s+rahatsiz\w*|fotofobi\w*|photophobia)\b/g, "zzfotofobi"],
    [/\b(?:petesi\w*|purpura\w*)\b/g, "zzpetesi"],
    [/\b(?:fontanel\w*\s+(?:bombe\w*|sis\w*|kabari\w*))\b/g, "zzfontanelbombe"],
    [/\b(?:bilinc|consciousness|koma|komada)\w*/g, "zzbilinc"],
    [/\b(?:bilinc\w*\s+(?:yok|kapali)|bilinci\s+kapali)\b/g, "zzbilinc"],
    [/\b(?:nabiz\s+(?:yok\w*|alim\w*)|nabzi\s+yok\w*|pulse\s+yok\w*)\b/g, "zznabizyok"],
    [/\b(?:solunum\s+(?:yok\w*|durdu|almiyor)|solunumu\s+yok\w*)\b/g, "zzsolunumyok"],
    [/\b(?:sirt(?:ina|i|ta|a|tan)?\s+(?:yayil\w*|agri\w*)|sirt\s+agrisi|sirtta\s+agri\w*|arkasina\s+yayil\w*|kurek\s+arasi\s+agri\w*)\b/g, "zzsirtagrisi"],
    [/\b(?:goz\s+yasi\s+(?:yok\w*|gelmiyor)|gozlerde\s+yas\s+yok\w*|goz\s+yasi\s+yoklugu)\b/g, "zzgozyasiyok"],
    [/\b(?:agiz\s+kurulugu|kuru\s+agiz|agiz\s+ici\s+kuruluk|mukoza\w*\s+kuru\w*|dudaklar\s+kuru\w*)\b/g, "zzagizkurulugu"],
    [/\b(?:fontanel\w*\s+(?:cokuk\w*|depres\w*|cokme\w*))\b/g, "zzfontanelcokuk"],
    [/\b(?:az\s+idrar|idrar\s+cikisi\s+az\w*|idrar\s+miktari\s+az\w*|oliguri\w*|anuri\w*|idrar\s+yok\w*|idrari\s+yok\w*|idrar\s+cikmiyor|idrar\s+yapmiyor|idrar\s+gelmiyor)\b/g, "zzidraraz"],
    [/\b(?:antikoagulan\w*|varfarin\w*|warfarin\w*|apiksaban\w*|rivaroksaban\w*|dabigatran\w*|edoksaban\w*|enoksaparin\w*)\b/g, "zzantikoagulan"],
    [/\b(?:antiplatelet\w*|antiagregan\w*|klopidogrel\w*|tikagrelor\w*|prasugrel\w*|aspirin\s+(?:kullanan|kullaniyor|alan|aliyor|icen|icti)\w*)\b/g, "zzantiplatelet"],
    [/\b(?:kafa\s+travma\w*|bas\s+travma\w*|kafaya\s+darbe\w*|kafa\s+dersi|kafa\s+carpm\w*)\b/g, "zzkafatravmasi"],
    [/\b(?:iki\s+kol(?:da|dan)?\s+(?:arasi\s+)?(?:tansiyon|kb|nabiz)\s+fark\w*|kollar\s+arasi\s+(?:tansiyon|kb|nabiz)\s+fark\w*|(?:tansiyon|kb|nabiz)\s+farki)\b/g, "zzkolkbfarki"],
    [/\b(?:toksik\s+gorunum\w*|toksik\s+gorunuyor)\b/g, "zztoksik"],
    [/\b(?:konfuzyon|confusion|deliryum)\w*/g, "zzkonfuzyon"],
    [/\b(?:bas\s+donmesi|bas\s+donme\w*|vertigo|dizziness|dizzy)\w*/g, "zzvertigo"],
    [/\b(?:bayilma|bayginlik|senkop|syncope)\w*|\bkendini\s+kaybetme\w*/g, "zzsenkop"],
    [/\b(?:ajitasyon|ajite|saldirgan)\w*/g, "zzajitasyon"],
    // enfeksiyon / zehirlenme
    [/\b(?:enfeksiyon|infeksiyon|infection)\w*/g, "zzenfeksiyon"],
    [/\bilac\s+(?:zehir\w*|intoksik\w*|overdose\w*)/g, "zzzehirlenme"],
    [/\b(?:ilac|hap|uyusturucu|eroin|kokain|esrar|sakinlestirici|uyku\s+hapi)\s+(?:icti|icen|icmis|icme|ald[ie]|alan|yuttu|yutan|yutmus|kullandi|kullanan)\w*/g, "zzzehirlenme"],
    [/\b(?:zehir\w*|zahirlan\w*|intoksikasyon\w*|intoxication\w*|overdose\w*|doz\s+asimi\w*|asiri\s+doz\w*)/g, "zzzehirlenme"],
    [/\bidrar\s+yapam\w*/g, "zzidraryapamama"],
    [/\b(?:pnomoni|pneumoni|zaturre)\w*/g, "zzpnomoni"],
    [/\b(?:tuberkuloz|verem)\w*/g, "zztuberkuloz"],
    [/\b(?:sarilik|ikter|jaundice)\w*/g, "zzsarilik"],
    // KBB / göz / üriner
    [/\b(?:epistaks|burun\s+kanama|nosebleed)\w*/g, "zzepistaksis"],
    [/\b(?:hemoptizi|hemoptysis|kan\s+tukur)\w*/g, "zzhemoptizi"],
    [/\b(?:dizuri|dysuri|idrar\s+yanma|idrar\s+yaparken\s+yanma)\w*/g, "zzdizuri"],
    [/\b(?:cis\w*\s+(?:yaparken\s+)?yan\w*|idrar\w*\s+yaparken\s+yan\w*)\b/g, "zzdizuri"],
    [/\b(?:kasik\s+agri\w*|kasikta\s+agri\w*|kasik\s+bolgesinde\s+agri\w*)\b/g, "zzkarinagrisi"],
    [/\b(?:sik\s+idrara\s+cikma\w*|idrara\s+sik\s+cikma\w*|idrar\s+siklig\w*|pollakiyuri\w*|nokturi\w*|gece\s+idrara\s+kalkma\w*)\b/g, "zzidrarsikligi"],
    [/\b(?:(?:sik\s+)?cis\w*\s+gel\w*|sik\s+idrara\s+cik\w*)\b/g, "zzidrarsikligi"],
    // travma / ortopedi
    [/\b(?:kirik|kirigi|fraktur|fracture)\w*/g, "zzkirik"],
    [/\b(?:cikik|cikigi|dislokasyon|dislocation)\w*/g, "zzcikik"],
    [/\b(?:yanik|yanigi|burn)\w*/g, "zzyanik"],
    [/\b(?:yara|yaralanma|laserasyon|laceration)\w*/g, "zzyara"],
    // gebelik / doğum
    [/\b(?:gebe|gebelik|hamile|hamilelik|pregnan)\w*/g, "zzgebelik"],
    [/\b(?:dogum|birth|delivery)\w*/g, "zzdogum"],
    [/\b(?:dusuk|abortus|abortion|miscarriage)\w*/g, "zzdusuk"],
    [/\b(?:opasite\w*|infiltrasyon\w*|infiltrat\w*|konsolidasyon\w*)\b/g, "zzopasite"],
    [/\b(?:ral|raller|krepitan\s+ral\w*|krepitasyon\w*)\b/g, "zzral"],
    [/\bcrp\s*(?:yukseklig\w*|yuksek\w*|artmis\w*|artar\w*|pozitif\w*|hafif\s+artmis\w*)\b/g, "zzcrpyuksek"],
    [/\b(?:bt|tomografi|mr|usg|ekg|rontgen|grafi|grafisi)\s+(?:temiz|normal|normaldir|ozelliksiz)\w*/g, " "],
    // genel: atak / alevlenme / kriz
    [/\b(?:alevlen|atak|atag|kriz|exacerba)\w*/g, "zzatak"],
    // dehidratasyon
    [/\b(?:dehidratasyon|dehidrasyon|deshidrat|su\s+kaybi|sivi\s+kaybi)\w*/g, "zzdehidratasyon"]
  ];

  var STOP_WORDS = {};
  ("nedir nasil neden nedenleri hangi hangisidir belirti belirtileri bulgu bulgulari hasta hastada hastalar hastalarda icin ile ve veya bir bu ne mi mu mudur midir olan olur yapar eder gelir gibi gore kadar sonra once cok en daha ise ya da de ki yedim yedi yiyen yemek oldu oldum gordum gecti gecmiyor simdi suanda").split(" ").forEach(function (w) { STOP_WORDS[w] = true; });

  function applySynRules(folded) {
    var out = folded;
    for (var i = 0; i < SYN_RULES.length; i++) {
      out = out.replace(SYN_RULES[i][0], " " + SYN_RULES[i][1] + " ");
    }
    return out.replace(/\s+/g, " ").trim();
  }
  function normalizeText(s) {
    return applySynRules(fold(s)).replace(/(\d),(\d)/g, "$1.$2");
  }
  function normalizeQuery(raw) {
    var f = fold(raw).replace(/(\d)[.,](\d)/g, "$1.$2").replace(/[^a-z0-9.\s]/g, " ").replace(/(^|\s)\.+|\.+(?=\s|$)/g, " ");
    var parts = f.split(/\s+/).filter(function (t) { return t && !STOP_WORDS[t]; });
    if (!parts.length) return "";
    return applySynRules(parts.join(" "));
  }
  function escHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  window.ACIL_SEARCH_UTIL = {
    fold: fold,
    normalizeText: normalizeText,
    normalizeQuery: normalizeQuery,
    applySynRules: applySynRules
  };
  var TOKEN_LABELS = {
    zzdispne: "nefes darlığı", zzsolunumyetmezligi: "solunum yetmezliği", zzhirilti: "hırıltı", zzoksuruk: "öksürük", zzbalgam: "balgam",
    zzkalpyetmezligi: "kalp yetmezliği", zzatak: "atak / alevlenme / kriz", zztasikardi: "taşikardi / çarpıntı", zzbradikardi: "bradikardi",
    zzhipotansiyon: "hipotansiyon / düşük tansiyon", zzhipertansiyon: "hipertansiyon / yüksek tansiyon", zztansiyon: "tansiyon",
    zzhipoglisemi: "hipoglisemi / düşük şeker", zzhiperglisemi: "hiperglisemi / yüksek şeker", zzkanama: "kanama", zzsok: "şok",
    zzates: "ateş", zzkarinagrisi: "karın ağrısı", zzbasagrisi: "baş ağrısı", zzgogusagrisi: "göğüs ağrısı", zzbogazagrisi: "boğaz ağrısı",
    zzbulanti: "bulantı", zzkusma: "kusma", zzishal: "ishal", zzkabizlik: "kabızlık", zzhalsizlik: "halsizlik / yorgunluk",
    zztitreme: "titreme", zzterleme: "terleme", zzsislik: "şişlik / ödem", zzkizariklik: "kızarıklık", zzdokuntu: "döküntü",
    zzkasilma: "kasılma / spazm", zzinme: "inme / felç", zznobet: "nöbet", zzbilinc: "bilinç değişikliği", zzkonfuzyon: "konfüzyon",
    zzvertigo: "baş dönmesi", zzsenkop: "bayılma / senkop", zzajitasyon: "ajitasyon", zzenfeksiyon: "enfeksiyon", zzzehirlenme: "zehirlenme", zzgorme: "görme bozukluğu / bulanıklığı", zzopasite: "opasite / infiltrasyon / konsolidasyon", zzral: "ral / krepitan ral", zzcrpyuksek: "CRP yüksekliği / artışı", zzidrarsikligi: "idrara sık çıkma / pollakiyüri",
    zzpnomoni: "pnömoni", zztuberkuloz: "tüberküloz", zzsarilik: "sarılık", zzepistaksis: "burun kanaması", zzhemoptizi: "hemoptizi",
    zzdizuri: "idrar yaparken yanma", zzkirik: "kırık", zzcikik: "çıkık", zzyanik: "yanık", zzyara: "yara", zzgebelik: "gebelik",
    zzdogum: "doğum", zzdusuk: "düşük", zzdehidratasyon: "dehidratasyon", zzidraryapamama: "idrar yapamama",
    zzensesertligi: "ense sertliği", zzfotofobi: "ışık hassasiyeti / fotofobi", zzpetesi: "peteşi / purpura", zzfontanelbombe: "fontanel bombeliği",
    zzfontanelcokuk: "fontanel çöküklüğü", zzsirtagrisi: "sırt ağrısı / sırta yayılım", zzgozyasiyok: "göz yaşı yokluğu",
    zzagizkurulugu: "ağız kuruluğu", zzidraraz: "az idrar / oligüri", zzantikoagulan: "antikoagülan kullanımı", zzantiplatelet: "antiplatelet kullanımı",
    zzkafatravmasi: "kafa travması", zzkolkbfarki: "iki kol arası tansiyon/nabız farkı", zztoksik: "toksik görünüm",
    zznabizyok: "nabız yok / kardiyak arrest", zzsolunumyok: "solunum yok / apne",
    zzensesertligi: "ense sertliği", zzfotofobi: "ışık hassasiyeti / fotofobi", zzpetesi: "peteşi / purpura", zzfontanelbombe: "fontanel bombeliği",
    zzfontanelcokuk: "fontanel çöküklüğü", zzsirtagrisi: "sırt ağrısı / sırta yayılım", zzgozyasiyok: "göz yaşı yokluğu",
    zzagizkurulugu: "ağız kuruluğu", zzidraraz: "az idrar / oligüri", zzantikoagulan: "antikoagülan kullanımı", zzantiplatelet: "antiplatelet kullanımı",
    zzkafatravmasi: "kafa travması", zzkolkbfarki: "iki kol arası tansiyon/nabız farkı", zztoksik: "toksik görünüm",
    zznabizyok: "nabız yok / kardiyak arrest", zzsolunumyok: "solunum yok / apne"
  };
  function tokenLabel(t) { return TOKEN_LABELS[t] || String(t || "").replace(/^zz/, ""); }
  function escRe(s) {
    return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  var FIELD_LABELS = {
    tani: "Tanı",
    klinik: "Klinik",
    anamnez: "Anamnez",
    fizik: "Fizik",
    ayirici: "Ayırıcı tanı",
    lab: "Lab / görüntüleme",
    kriter: "Kriter",
    tedavi: "Tedavi",
    komplikasyon: "Komplikasyon",
    izlem: "İzlem",
    hastane: "Hastane / YB",
    ayaktan: "Ayaktan / taburcu",
    lab_yorum: "Lab yorumu",
    detay: "Ayrıntılı anlatım",
    uygulama: "Uygulama adımları"
  };
  var FIELD_KEYS = Object.keys(FIELD_LABELS);
  var URGENT_LABEL = { kirmizi: "KIRMIZI", sari: "SARI", yesil: "YEŞİL" };

  // Arama korpusu (acil-search.js) ilk açılışta yüklenmez; boş ekran statik dizinle gelir, yazma/örnek/arama anında
  // korpus istek üzerine getirilir ve initSearch() yeniden çalışır.
  function initSearchDeferred() {
    var input = $("#searchInput");
    var form = $("#searchForm");
    var meta = $("#searchMeta");
    if (!window.ACIL_LAZY) return;
    var booting = false;
    function boot() {
      if (window.ACIL_DATA || booting) return;
      booting = true;
      if (meta) meta.textContent = "Arama verileri yükleniyor…";
      window.ACIL_LAZY.load("assets/acil-search.js").then(function () {
        booting = false;
        initSearch();
      }, function () {
        booting = false;
        if (meta) meta.textContent = "Arama verileri yüklenemedi; bağlantını kontrol edip tekrar dene.";
      });
    }
    var initialQ = "";
    try { initialQ = (new URLSearchParams(location.search).get("q") || "").trim(); } catch (e) {}
    if (initialQ) { boot(); return; }
    if (input) {
      input.addEventListener("focus", boot, { once: true });
      input.addEventListener("input", function () {
        if (!window.ACIL_DATA) { clearTimeout(input._acilBootTimer); input._acilBootTimer = setTimeout(boot, 120); }
      });
    }
    if (form) form.addEventListener("submit", function (e) {
      if (!window.ACIL_DATA) { e.preventDefault(); boot(); }
    });
    $$(".qchip[data-q]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        if (input) input.value = chip.getAttribute("data-q") || "";
        boot();
      });
    });
  }

  function initSearch() {
    if (!$("#searchResults")) return;
    if (!window.ACIL_DATA) { initSearchDeferred(); return; }
    var DATA = window.ACIL_DATA;
    var input = $("#searchInput");
    var form = $("#searchForm");
    var meta = $("#searchMeta");
    var results = $("#searchResults");
    var revLoading = false;
    function kickReverseData() {
      if (!window.ACIL_LAZY) return;
      if (!window.ACIL_TERMS) window.ACIL_LAZY.terms().catch(function () {});
      if (!window.ACIL_DRUGS) window.ACIL_LAZY.drugs().catch(function () {});
    }

    var catMap = {};
    DATA.categories.forEach(function (c) { catMap[c.slug] = c; });

    var rows = DATA.diseases.map(function (d) {
      var cat = catMap[d.cat] || { name: d.cat, color: "#0f766e", icon: "📁", slug: d.cat };
      var folded = {};
      FIELD_KEYS.forEach(function (k) { folded[k] = normalizeText(d.fields[k] || ""); });
      var nameF = normalizeText(d.name);
      var akaF = normalizeText((d.aka || "") + " " + (d.keywords || ""));
      var redF = normalizeText(d.redflag || "");
      return {
        d: d, cat: cat, name: nameF, aka: akaF, red: redF, catName: normalizeText(cat.name || ""), fields: folded,
        segs: [{ t: nameF }, { t: akaF }, { t: redF }].concat(FIELD_KEYS.map(function (k) { return { t: folded[k] }; }))
      };
    });

    var globalText = rows.map(function (r) { return r.segs.map(function (s) { return s.t; }).join(" "); }).join(" ");
    var vocabCache = null;
    function getVocab() {
      if (vocabCache) return vocabCache;
      var seen = {}, words = globalText.split(/[^a-z0-9]+/);
      for (var i = 0; i < words.length; i++) if (words[i].length >= 4) seen[words[i]] = true;
      vocabCache = Object.keys(seen);
      return vocabCache;
    }
    function editDist1(a, b) {
      if (a === b) return true;
      var la = a.length, lb = b.length;
      if (Math.abs(la - lb) > 1) return false;
      if (la === lb) { var d = 0; for (var i = 0; i < la; i++) if (a[i] !== b[i]) d++; return d <= 1; }
      var s = la < lb ? a : b, l = la < lb ? b : a, si = 0, li = 0, sk = 0;
      while (si < s.length && li < l.length) {
        if (s[si] === l[li]) { si++; li++; }
        else { sk++; li++; if (sk > 1) return false; }
      }
      return true;
    }
    function fuzzyFixToken(tok) {
      if (tok.length < 4) return null;
      var words = getVocab(), best = null;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (Math.abs(w.length - tok.length) > 1 || w[0] !== tok[0]) continue;
        if (editDist1(tok, w)) { if (!best || w.length < best.length || w === tok) { best = w; if (w.length === tok.length) break; } }
      }
      return best && best !== tok ? best : null;
    }

    function highlight(raw, terms) {
      var text = String(raw == null ? "" : raw);
      var safe = (terms || []).filter(function (t) { return t && t.length >= 2; }).sort(function (a, b) { return b.length - a.length; });
      if (!safe.length) return escHtml(text);
      var re = new RegExp("(" + safe.map(escRe).join("|") + ")", "gi");
      var out = "";
      var last = 0;
      var m;
      while ((m = re.exec(text))) {
        out += escHtml(text.slice(last, m.index)) + "<mark>" + escHtml(m[0]) + "</mark>";
        last = m.index + m[0].length;
        if (m.index === re.lastIndex) re.lastIndex++;
      }
      out += escHtml(text.slice(last));
      return out;
    }

    function makeSnippet(text, terms, maxLen) {
      var flat = String(text == null ? "" : text).replace(/\s+/g, " ").trim();
      maxLen = maxLen || 190;
      if (flat.length <= maxLen) return flat;
      var low = fold(flat);
      var pos = -1;
      (terms || []).forEach(function (t) {
        var p = low.indexOf(t);
        if (p !== -1 && (pos === -1 || p < pos)) pos = p;
      });
      if (pos === -1) return flat.slice(0, maxLen).trim() + "…";
      var start = Math.max(0, pos - 55);
      var end = Math.min(flat.length, start + maxLen);
      return (start > 0 ? "…" : "") + flat.slice(start, end).trim() + (end < flat.length ? "…" : "");
    }

    function renderAll() {
      meta.textContent = DATA.diseases.length + " hastalık • " + DATA.categories.length + " kategori";
      var html = '<div class="all-head">Tüm aciller — kategoriye göre</div><div class="all-index">';
      DATA.categories.forEach(function (cat) {
        var list = DATA.diseases.filter(function (d) { return d.cat === cat.slug; });
        html += '<div class="all-cat"><h3><a href="' + escHtml(cat.href) + '" style="--c:' + escHtml(cat.color) + '"><span>' + (cat.icon || "📁") + "</span>" + escHtml(cat.name) + '</a><span class="all-count">' + list.length + "</span></h3><ul>";
        list.forEach(function (d) {
          html += '<li><a href="' + escHtml(d.href) + '">' + escHtml(d.name) + "</a></li>";
        });
        html += "</ul></div>";
      });
      html += "</div>";
      results.innerHTML = html;
    }

    function searchDiseases(rawQ) {
      var q = normalizeQuery(rawQ);
      if (!q) return { tokens: [], full: [], partial: [], q: "", fuzzy: [] };
      var tokens = q.split(/\s+/).filter(Boolean).filter(function (t, i, arr) { return arr.indexOf(t) === i; });
      // yazım hatası toleransı: sitede hiç geçmeyen sözcük için 1 harf farklı en yakın sözcüğü dene
      var fuzzyNotes = [];
      tokens = tokens.map(function (tok) {
        if (tok.length >= 4 && globalText.indexOf(tok) === -1) {
          var fix = fuzzyFixToken(tok);
          if (fix) { fuzzyNotes.push(tok + " → " + fix); return fix; }
        }
        return tok;
      });
      q = tokens.join(" ");
      var out = [];
      rows.forEach(function (r) {
        var total = 0;
        var matchedTokens = [];
        var missing = [];
        var matchedFields = [];
        for (var ti = 0; ti < tokens.length; ti++) {
          var tok = tokens[ti];
          var ts = 0;
          if (r.name.indexOf(tok) !== -1) ts += 14;
          if (r.aka.indexOf(tok) !== -1) ts += 7;
          if (r.red.indexOf(tok) !== -1) ts += 5;
          if (r.catName.indexOf(tok) !== -1) ts += 2;
          var bestField = null;
          for (var fi = 0; fi < FIELD_KEYS.length; fi++) {
            var k = FIELD_KEYS[fi];
            var idx = r.fields[k].indexOf(tok);
            if (idx !== -1) {
              var sc = 3 + (k === "tani" ? 1 : 0);
              if (!bestField || sc > bestField.sc) bestField = { key: k, idx: idx, sc: sc };
            }
          }
          if (bestField) {
            ts += bestField.sc;
            matchedFields.push({ key: bestField.key, idx: bestField.idx });
          }
          if (ts > 0) { matchedTokens.push(tok); total += ts; }
          else missing.push(tok);
        }
        if (!matchedTokens.length) return;
        var all = missing.length === 0;
        var phrase = all && (r.name.indexOf(q) !== -1 || r.aka.indexOf(q) !== -1 || r.red.indexOf(q) !== -1 || FIELD_KEYS.some(function (k) { return r.fields[k].indexOf(q) !== -1; }));
        var sameSeg = all && r.segs.some(function (s) {
          return tokens.every(function (t) { return s.t.indexOf(t) !== -1; });
        });
        if (phrase) total += 40;
        else if (sameSeg) total += 12;
        if (r.d.urgent === "kirmizi") total += 3;
        else if (r.d.urgent === "sari") total += 1;
        out.push({ r: r, score: total, matchedTokens: matchedTokens, missing: missing, all: all, phrase: phrase, sameSeg: sameSeg, matchedFields: matchedFields });
      });
      var full = out.filter(function (x) { return x.all; }).sort(function (a, b) {
        return b.score - a.score || a.r.d.name.localeCompare(b.r.d.name, "tr");
      });
      var partial = out.filter(function (x) { return !x.all; }).sort(function (a, b) {
        return b.matchedTokens.length - a.matchedTokens.length || b.score - a.score || a.r.d.name.localeCompare(b.r.d.name, "tr");
      });
      return { tokens: tokens, full: full.slice(0, 60), partial: partial.slice(0, 40), q: q, fuzzy: fuzzyNotes };
    }

    function findMentions(term, limit) {
      var nt = normalizeText(term || "");
      if (!nt) return [];
      var res = [];
      rows.forEach(function (r) {
        for (var fi = 0; fi < FIELD_KEYS.length; fi++) {
          var k = FIELD_KEYS[fi];
          if (r.fields[k].indexOf(nt) !== -1) {
            res.push({ r: r, key: k });
            break;
          }
        }
      });
      res.sort(function (a, b) {
        var ua = a.r.d.urgent === "kirmizi" ? 0 : a.r.d.urgent === "sari" ? 1 : 2;
        var ub = b.r.d.urgent === "kirmizi" ? 0 : b.r.d.urgent === "sari" ? 1 : 2;
        return ua - ub || a.r.d.name.localeCompare(b.r.d.name, "tr");
      });
      return res.slice(0, limit || 6);
    }

    function reverseHits(rawQ, normTokens) {
      var folded = fold(rawQ).trim();
      var foldedNum = folded.replace(/(\d),(\d)/g, "$1.$2").replace(/(\d),(\d)/g, "$1.$2");
      var rawTokens = foldedNum.split(/[\s,;]+/).filter(function (t) { return t.length >= 2 && !STOP_WORDS[t]; });
      var out = { drugs: [], terms: [], doses: [] };
      if (!rawTokens.length || rawTokens.length > 6) return out;
      var DRUGS = window.ACIL_DRUGS || {};
      Object.keys(DRUGS).forEach(function (k) {
        var info = DRUGS[k] || {};
        var strong = fold(k + " " + (info.name || "") + " " + (info.brands || ""));
        if (!rawTokens.every(function (t) { return strong.indexOf(t) !== -1; })) return;
        out.drugs.push({ key: k, info: info, mentions: findMentions(k, 6) });
      });
      out.drugs.sort(function (a, b) {
        var an = fold(a.info.name || a.key), bn = fold(b.info.name || b.key);
        var ai = an.indexOf(folded) === 0 ? 0 : 1, bi = bn.indexOf(folded) === 0 ? 0 : 1;
        return ai - bi || an.localeCompare(bn, "tr");
      });
      out.drugs = out.drugs.slice(0, 5);

      var TERMS = window.ACIL_TERMS || {};
      Object.keys(TERMS).forEach(function (k) {
        var v = TERMS[k] || {};
        var strong = fold(k + " " + (v.name || "") + " " + (v.abbr || ""));
        if (!rawTokens.every(function (t) { return strong.indexOf(t) !== -1; })) return;
        out.terms.push({ key: k, info: v });
      });
      out.terms.sort(function (a, b) {
        var ak = a.key === folded ? 0 : 1, bk = b.key === folded ? 0 : 1;
        return ak - bk || String(a.info.name || a.key).localeCompare(String(b.info.name || b.key), "tr");
      });
      out.terms = out.terms.slice(0, 6);

      var DOSE = window.ACIL_DOSES;
      if (DOSE && Array.isArray(DOSE.drugs)) {
        function doseNumText(d) {
          if (!d) return "";
          var vals = [];
          ["value", "max", "min"].forEach(function (k) { if (d[k] != null) vals.push(String(d[k]).replace(",", ".")); });
          return vals.join(" ") + " " + (d.unit || "") + (d.mode === "perkg" ? " /kg kiloya gore" : "");
        }
        DOSE.drugs.forEach(function (drug) {
          var drugHay = fold(drug.name + " " + (drug.aliases || []).join(" "));
          var drugDirect = drugHay.indexOf(foldedNum) !== -1;
          drug.doses.forEach(function (dose) {
            var hay = fold(drug.name + " " + (drug.aliases || []).join(" ") + " " + dose.label + " " + dose.route + " " + (dose.note || "") + " " + doseNumText(dose.adult) + " " + doseNumText(dose.child) + " " + (dose.frequency || ""));
            var numericHit = /\d/.test(foldedNum) && rawTokens.every(function (t) { return hay.indexOf(t) !== -1; });
            var ok = drugDirect || numericHit;
            if (ok) out.doses.push({ drug: drug, dose: dose });
          });
        });
        out.doses = out.doses.slice(0, 6);
      }
      return out;
    }

    function resultHTML(item, rawTerms) {
      var r = item.r;
      var d = r.d;
      var cat = r.cat;
      var matchedKeys = [];
      item.matchedFields.forEach(function (m) { if (matchedKeys.indexOf(m.key) === -1) matchedKeys.push(m.key); });
      var bestKey = matchedKeys.length ? matchedKeys[0] : null;
      var source = bestKey ? d.fields[bestKey] : (d.redflag || d.fields.tani || "");
      var labelKey = bestKey || "tani";
      var snip = makeSnippet(source, rawTerms);
      var href = d.href + (bestKey ? "#f-" + bestKey : "");
      var labels = matchedKeys.slice(0, 3).map(function (k) {
        return '<span class="sr-flabel">' + escHtml(FIELD_LABELS[k]) + "</span>";
      }).join("");
      if (!labels) labels = '<span class="sr-flabel">' + escHtml(FIELD_LABELS[labelKey]) + "</span>";
      var urgentCls = d.urgent === "kirmizi" ? "urgent-red" : (d.urgent === "yesil" ? "urgent-green" : "urgent-yellow");
      var urgentTxt = URGENT_LABEL[d.urgent] || "SARI";
      var missingHtml = item.missing && item.missing.length
        ? '<span class="sr-missing"><strong>Eksik:</strong> ' + item.missing.map(function (t) { return '<span class="sr-miss-chip">' + escHtml(tokenLabel(t)) + "</span>"; }).join(" ") + "</span>"
        : "";
      return '<a class="sr-item' + (item.all ? "" : " sr-partial") + '" href="' + escHtml(href) + '">' +
        '<span class="sr-top"><span class="sr-cat"><span class="sr-dot" style="--sc:' + escHtml(cat.color) + '"></span>' + (cat.icon || "📁") + " " + escHtml(cat.name) + '</span><span class="urgent ' + urgentCls + '">' + urgentTxt + "</span></span>" +
        '<span class="sr-name">' + highlight(d.name, rawTerms) + "</span>" +
        '<span class="sr-fields">' + labels + "</span>" +
        (missingHtml ? '<span class="sr-missing-line">' + missingHtml + "</span>" : "") +
        '<span class="sr-snip">' + highlight(snip, rawTerms) + "</span>" +
        "</a>";
    }

    function reverseHTML(rev) {
      var html = "";
      if (!rev.drugs.length && !rev.terms.length && !rev.doses.length) return "";
      html += '<section class="sr-reverse" aria-label="İlaç, terim ve doz eşleşmeleri"><div class="sr-group-head">İlaç / terim / doz karşılıkları</div>';
      rev.drugs.forEach(function (h) {
        var info = h.info || {};
        html += '<div class="rev-card rev-drug"><div class="rev-top"><span class="rev-tag">İlaç</span><strong>' + escHtml(info.name || h.key) + '</strong><span class="rev-sub">' + escHtml(info.brands || "") + "</span></div>" +
          '<div class="rev-body"><span>Kullanım yolu: ' + escHtml(info.routes || "—") + " · Formlar: " + escHtml(info.forms || "—") + "</span></div>" +
          '<div class="rev-actions"><button type="button" class="rev-btn" data-open-drug="' + escHtml(h.key) + '">İlaç kartını aç</button>' +
          (window.ACIL_CALC && window.ACIL_CALC.doseDrugIdForTerm(h.key) ? '<a class="rev-link" href="doz-hesaplama.html#dose-' + escHtml(window.ACIL_CALC.doseDrugIdForTerm(h.key)) + '">Doz hesaplama →</a>' : "") + "</div>";
        if (h.mentions && h.mentions.length) {
          html += '<div class="rev-mentions"><span>Geçtiği hastalıklar:</span> ' + h.mentions.map(function (m) {
            return '<a href="' + escHtml(m.r.d.href) + "#f-" + m.key + '">' + escHtml(m.r.d.name) + "</a>";
          }).join(" · ") + "</div>";
        }
        html += "</div>";
      });
      rev.terms.forEach(function (h) {
        var info = h.info || {};
        var calcId = window.ACIL_CALC ? window.ACIL_CALC.forTerm(h.key) : null;
        html += '<div class="rev-card rev-term"><div class="rev-top"><span class="rev-tag">Terim</span><strong>' + escHtml(info.name || h.key) + "</strong>" + (info.abbr ? '<span class="rev-sub">' + escHtml(info.abbr) + "</span>" : "") + "</div>" +
          '<div class="rev-body">' + escHtml((info.definition || "").slice(0, 220)) + (String(info.definition || "").length > 220 ? "…" : "") + "</div>" +
          '<div class="rev-actions"><button type="button" class="rev-btn" data-open-term="' + escHtml(h.key) + '">Terim kartını aç</button>' +
          (calcId ? '<a class="rev-link" href="hesaplamalar.html#calc-' + escHtml(calcId) + '">Hesaplayıcıyı aç →</a>' : "") + "</div></div>";
      });
      function fmtDoseVal(d) {
        if (!d) return "";
        var val = String(d.value).replace(".", ",");
        return val + " " + d.unit + (d.mode === "perkg" ? "/kg" : "") + (d.max != null ? " (maks " + String(d.max).replace(".", ",") + " " + d.unit + ")" : "");
      }
      function doseSummary(dose) {
        var parts = [];
        if (dose.adult) parts.push("Yetişkin: " + fmtDoseVal(dose.adult));
        if (dose.child) parts.push("Çocuk: " + fmtDoseVal(dose.child));
        return parts.join(" · ");
      }
      rev.doses.forEach(function (h) {
        html += '<div class="rev-card rev-dose"><div class="rev-top"><span class="rev-tag">Doz</span><strong>' + escHtml(h.drug.name) + " — " + escHtml(h.dose.label) + '</strong><span class="rev-sub">' + escHtml(h.dose.route) + "</span></div>" +
          '<div class="rev-body rev-dose-vals">' + escHtml(doseSummary(h.dose)) + "</div>" +
          '<div class="rev-actions"><a class="rev-link" href="doz-hesaplama.html#dose-' + escHtml(h.drug.id) + '">Doz hesaplama aracına git →</a></div></div>';
      });
      html += "</section>";
      return html;
    }

    function updateURL(q) {
      try {
        if (q) history.replaceState(null, "", location.pathname + "?q=" + encodeURIComponent(q));
        else history.replaceState(null, "", location.pathname);
      } catch (e) {}
    }

    // son aramalar (cihazda saklanır)
    var recentWrap = $("#recentSearchWrap");
    function readRecent() { try { var v = JSON.parse(localStorage.getItem("acil-recent-search") || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
    function writeRecent(v) { try { localStorage.setItem("acil-recent-search", JSON.stringify(v)); } catch (e) {} }
    function saveRecent(q) {
      q = String(q || "").trim(); if (q.length < 2) return;
      var list = readRecent().filter(function (x) { return x && String(x).toLocaleLowerCase("tr") !== q.toLocaleLowerCase("tr"); });
      list.unshift(q); writeRecent(list.slice(0, 8)); renderRecent();
    }
    function renderRecent() {
      if (!recentWrap) return;
      var list = readRecent();
      if (!list.length) { recentWrap.hidden = true; recentWrap.innerHTML = ""; return; }
      recentWrap.hidden = false;
      recentWrap.innerHTML = '<span class="rs-label">🕘 Son aramaların:</span>' +
        list.map(function (x) { return '<button type="button" class="qchip recent-q" data-rq="' + escHtml(x) + '">' + escHtml(x) + "</button>"; }).join("") +
        '<button type="button" class="rs-clear" id="recentClear">Temizle</button>';
    }
    if (recentWrap) recentWrap.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-rq]") : null;
      if (b) {
        input.value = b.getAttribute("data-rq") || "";
        if ((input.value || "").trim()) kickReverseData();
        clearTimeout(timer); render(); saveRecent(input.value); input.focus(); return;
      }
      if (e.target && e.target.id === "recentClear") { writeRecent([]); renderRecent(); }
    });

    function render() {
      var rawQ = (input.value || "").trim();
      if (!rawQ) {
        renderAll();
        updateURL("");
        return;
      }
      var ds = searchDiseases(rawQ);
      var rev = reverseHits(rawQ, ds.tokens);
      // ters arama verisi (terim/ilaç) henüz yüklenmediyse arka planda getir ve sonuçları tamamla
      if (rawQ && window.ACIL_LAZY && (!window.ACIL_TERMS || !window.ACIL_DRUGS) && !revLoading) {
        revLoading = true;
        Promise.all([window.ACIL_LAZY.terms(), window.ACIL_LAZY.drugs()]).then(function () {
          revLoading = false;
          if ((input.value || "").trim()) render();
        }, function () { revLoading = false; });
      }
      // doz araması (ör. "0,5 mg adrenalin"): hastalık metinlerindeki sayı eşleşmelerini göstermeden yalnızca doz karşılığını ver
      var qf = fold(rawQ);
      var isDoseQuery = rev.doses.length > 0 && /\d/.test(qf) && /(^|\s)(mg|mcg|µg|ug|g|ml|iu|unite|meq)(\s|$)/.test(qf);
      if (isDoseQuery) { ds.full = []; ds.partial = []; }
      var terms = rawQ.split(/\s+/).filter(function (t) { return t.length >= 2; });
      if (!terms.length) terms = [rawQ];
      var hasRev = rev.drugs.length || rev.terms.length || rev.doses.length;
      var html = "";
      if (ds.full.length) {
        html += '<div class="sr-group-head">Tam eşleşen hastalıklar <span class="sr-count">' + ds.full.length + "</span></div>";
        html += '<div class="sr-list">' + ds.full.map(function (item) { return resultHTML(item, terms); }).join("") + "</div>";
      }
      if (ds.partial.length) {
        html += '<div class="sr-group-head sr-partial-head">Kısmi eşleşmeler <span class="sr-count">' + ds.partial.length + "</span></div>" +
          '<p class="sr-group-note">Yazdığınız belirtilerin tamamı bu hastalıkta görülmüyor olabilir. <strong>Eksik</strong> etiketli belirti(ler) yoksa bile bu tanı düşünülebilir; klinikle doğrulayın.</p>' +
          '<div class="sr-list">' + ds.partial.map(function (item) { return resultHTML(item, terms); }).join("") + "</div>";
      }
      // ilaç / terim / doz karşılıkları her zaman hastalık sonuçlarının altında gösterilir
      if (hasRev) html += reverseHTML(rev);
      if (!ds.full.length && !ds.partial.length && !hasRev) {
        html = '<div class="search-empty">“' + escHtml(rawQ) + '” için sonuç bulunamadı.<br><span style="font-size:.82rem">Farklı bir kelime dene: belirti, ilaç, kısaltma veya hastalık adı. Birden fazla belirtiyi boşlukla yazabilirsin (ör. ateş karın ağrısı kusma).</span></div>';
      }
      var metaParts = [];
      if (ds.fuzzy && ds.fuzzy.length) metaParts.push("Yakın arama: " + ds.fuzzy.join(", "));
      if (ds.full.length) metaParts.push(ds.full.length + " tam");
      if (ds.partial.length) metaParts.push(ds.partial.length + " kısmi");
      if (rev.drugs.length) metaParts.push(rev.drugs.length + " ilaç");
      if (rev.terms.length) metaParts.push(rev.terms.length + " terim");
      if (rev.doses.length) metaParts.push(rev.doses.length + " doz");
      meta.textContent = metaParts.length ? metaParts.join(" • ") + " eşleşme" : "Sonuç bulunamadı";
      results.innerHTML = html;
    }

    results.addEventListener("click", function (e) {
      var b = e.target.closest ? e.target.closest("[data-open-drug],[data-open-term]") : null;
      if (!b) return;
      e.preventDefault();
      if (b.hasAttribute("data-open-drug") && window.ACIL_UI) window.ACIL_UI.openDrugKey(b.getAttribute("data-open-drug"));
      else if (b.hasAttribute("data-open-term") && window.ACIL_UI) window.ACIL_UI.openTermKey(b.getAttribute("data-open-term"));
    });

    var initial = "";
    try { initial = new URLSearchParams(location.search).get("q") || ""; } catch (e) {}
    if (initial) input.value = initial;

    var timer = null, saveTimer = null;
    function scheduleSaveRecent() {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { var v = (input.value || "").trim(); if (v.length >= 3) saveRecent(v); }, 700);
    }
    input.addEventListener("input", function () {
      if ((input.value || "").trim()) kickReverseData();
      clearTimeout(timer);
      timer = setTimeout(render, 90);
      scheduleSaveRecent();
    });
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        clearTimeout(timer);
        render();
        saveRecent(input.value);
      });
    }
    $$(".qchip[data-q]").forEach(function (c) {
      c.addEventListener("click", function () {
        input.value = c.getAttribute("data-q") || "";
        clearTimeout(timer);
        render();
        saveRecent(input.value);
        input.focus();
      });
    });
    renderRecent();
    var initQ = (input.value || "").trim();
    if (initQ.length >= 3) saveRecent(initQ);
    render();
  }

  // ------------------------------------------------------------------ bilgi kartları (tıkla-aç, taşı, sabitle, kapat)
  var INFO_CARDS = [];
  var INFO_Z = 400;
  var ABBR_TIP = null;

  function normKey(s) {
    return String(s == null ? "" : s).trim().toLocaleLowerCase("tr").replace(/\s+/g, " ");
  }
  function getTerms() { return window.ACIL_TERMS || {}; }
  function getDrugs() { return window.ACIL_DRUGS || {}; }
  function drugCanonicalKey(key) {
    var k = normKey(key);
    var D = window.ACIL_DRUGS || {};
    if (D[k]) return k;
    var k2 = k.replace(/\s+/g, " ");
    if (D[k2]) return k2;
    for (var kk in D) {
      if (Object.prototype.hasOwnProperty.call(D, kk) && D[kk] && normKey(D[kk].name || "") === k) return kk;
    }
    return null;
  }
  // terim/ilaç verisi artık istek üzerine (acil-lazy.js) yüklenir; kart açılmadan önce ilgili parçayı getir
  function ensureTermData(key, cb) {
    var k = normKey(key);
    var lazy = window.ACIL_LAZY;
    function richReady() {
      if (!window.ACIL_TERMS || !window.ACIL_TERMS[k]) return cb();
      if (window.ACIL_TERM_RICH && window.ACIL_TERM_RICH[k]) return cb();
      if (lazy && lazy.termChunk) lazy.termChunk(k).then(cb, cb);
      else cb();
    }
    if (window.ACIL_TERMS) { richReady(); return; }
    if (lazy && lazy.terms) lazy.terms().then(richReady, cb);
    else cb();
  }
  function ensureDrugData(key, cb) {
    var lazy = window.ACIL_LAZY;
    function richReady() {
      var kk = drugCanonicalKey(key);
      if (!kk) return cb();
      if (window.ACIL_DRUG_RICH && window.ACIL_DRUG_RICH[kk]) return cb();
      if (lazy && lazy.drugChunk) lazy.drugChunk(kk).then(cb, cb);
      else cb();
    }
    if (window.ACIL_DRUGS) { richReady(); return; }
    if (lazy && lazy.drugs) lazy.drugs().then(richReady, cb);
    else cb();
  }
  function rowHtml(label, value, cls) {
    if (!value) return "";
    var body = typeof value === "string" ? escHtml(value).replace(/\n/g, "<br>") : value;
    return '<div class="dp-row' + (cls ? " " + cls : "") + '"><dt>' + escHtml(label) + "</dt><dd>" + body + "</dd></div>";
  }
  function ctxFor(el) {
    var block = el.closest("li, p, td, dd");
    if (!block) return "";
    var routes = [];
    Array.prototype.forEach.call(block.querySelectorAll(".hl-route"), function (x) {
      var t = x.textContent.trim();
      if (t && routes.indexOf(t) === -1) routes.push(t);
    });
    var doses = [];
    Array.prototype.forEach.call(block.querySelectorAll(".hl-dose"), function (x) {
      var t = x.textContent.trim();
      if (t && doses.indexOf(t) === -1) doses.push(t);
    });
    var parts = [];
    if (doses.length) parts.push(doses.slice(0, 2).join(", "));
    if (routes.length) parts.push(routes.slice(0, 3).join(", "));
    return parts.join(" • ");
  }

  function termCardContent(el) {
    return termCardContentForKey(el.getAttribute("data-term"));
  }

  function rowHtmlRich(label, html, cls) {
    if (!html) return "";
    return '<div class="dp-row' + (cls ? " " + cls : "") + '"><dt>' + escHtml(label) + "</dt><dd>" + html + "</dd></div>";
  }

  function termBadges(info) {
    var out = "";
    if (info.catName) {
      out += '<span class="dp-badge dp-cat" style="--bc:' + escHtml(info.catColor || "#334155") + '">' +
        (info.catIcon ? escHtml(info.catIcon) + " " : "") + escHtml(info.catName) + "</span>";
    }
    if (info.priority) {
      var pl = info.priority === 1 ? "Kritik" : info.priority === 2 ? "Öncelikli" : "Genel";
      out += '<span class="dp-badge dp-prio prio-' + escHtml(String(info.priority)) + '" title="Kullanım yaygınlığı ve klinik öneme göre öncelik">' + pl + "</span>";
    }
    return out;
  }

  function termCardContentForKey(key) {
    var TERMS = getTerms();
    var info = TERMS[normKey(key)];
    if (!info) return null;
    var kind = info.kind || "Terim";
    var tagClass = "term";
    if (kind === "İşlem") tagClass = "proc";
    else if (kind === "EKG") tagClass = "ekg";
    else if (kind === "Kısaltma") tagClass = "abbr";
    else if (kind === "Klinik bulgu" || kind === "Semptom") tagClass = "finding";
    var rich = info.html || (window.ACIL_TERM_RICH && window.ACIL_TERM_RICH[normKey(key)]) || {};
    function richOf(field, label, cls, order) {
      var html = rich[field] || (info[field] ? escHtml(info[field]).replace(/\n/g, "<br>") : "");
      return html ? { order: order, html: rowHtmlRich(label, html, cls) } : null;
    }
    var rowsList = [];
    function add(row) { if (row) rowsList.push(row); }
    add(richOf("abbr", "Açılım", "dp-abbr-row", 10));
    add(richOf("definition", "Tanım", "dp-def-row", 20));
    if (info.image) {
      var cap = rich.imageCaption || (info.imageCaption ? escHtml(info.imageCaption) : "");
      add({ order: 25, html: '<div class="dp-row dp-fig-row"><dt>Görsel</dt><dd><figure class="dp-fig"><img src="' + escHtml(info.image) + '" alt="' + escHtml(info.imageCaption || info.name || key) + '" loading="lazy" decoding="async">' + (cap ? "<figcaption>" + cap + "</figcaption>" : "") + "</figure></dd></div>" });
    }
    if (kind === "İşlem") {
      if (info.steps && info.steps.length) {
        add({ order: 30, html: '<div class="dp-row dp-steps-row"><dt>Adım adım uygulama</dt><dd><ol class="dp-steps">' + info.steps.map(function (s, i) { return "<li>" + ((rich.steps && rich.steps[i]) || escHtml(s)) + "</li>"; }).join("") + "</ol></dd></div>" });
      }
      add(richOf("values", "Ekipman, doz ve enerji", "dp-values-row", 35));
      add(richOf("howto", "Ne zaman ve nasıl hazırlanır?", "dp-howto-row", 45));
      add(richOf("interpret", "İşlem sonrası ve karar", "dp-interp-row", 55));
      add(richOf("stages", "Evre / sınıflama", "dp-stages-row", 58));
      add(richOf("note", "Tuzak / dikkat", "dp-note-row", 70));
    } else if (kind === "EKG") {
      add(richOf("values", "Tanı ölçütleri / değerler", "dp-values-row", 30));
      add(richOf("interpret", "Ayırıcı tanı ve karar", "dp-interp-row", 40));
      add(richOf("howto", "Nasıl bakılır / değerlendirilir?", "dp-howto-row", 48));
      add(richOf("stages", "Evre / sınıflama", "dp-stages-row", 55));
      add(richOf("note", "Tuzak / dikkat", "dp-note-row", 70));
    } else {
      var st = info.scaleType || "";
      var valuesLabel = kind === "Kısaltma" ? "Ne ölçer / normal değerler" : "Değerler / eşikler";
      var stagesLabel = "Evre / sınıflama";
      if (st === "score") {
        valuesLabel = "Nasıl puanlanır? (maddeler ve puanlar)";
        stagesLabel = "Sınıflar / kesme değerleri";
      } else if (st === "classification") {
        valuesLabel = "Nasıl sınıflanır? (ölçütler)";
        stagesLabel = "Sınıflar / evreler";
      } else if (st === "formula") {
        valuesLabel = "Formül / hesaplama";
        stagesLabel = "Uygulama ve hedefler";
      } else if (st === "rule") {
        valuesLabel = "Karar kriterleri";
        stagesLabel = "Karar kuralı";
      } else if (st === "scale") {
        valuesLabel = "Ölçek maddeleri / puanlama";
        stagesLabel = "Değerlendirme / kesme değerleri";
      }
      add(richOf("values", valuesLabel, "dp-values-row", 30));
      add(richOf("stages", stagesLabel, "dp-stages-row", 38));
      add(richOf("howto", kind === "Kısaltma" ? "Ne işe yarar?" : "Nasıl bakılır / değerlendirilir?", "dp-howto-row", 45));
      add(richOf("interpret", kind === "Kısaltma" ? "Nasıl yorumlanır / kullanılır" : "Nasıl yorumlanır", "dp-interp-row", 55));
      add(richOf("note", "Tuzak / dikkat", "dp-note-row", 70));
    }
    var calcId = window.ACIL_CALC ? window.ACIL_CALC.forTerm(normKey(key)) : null;
    if (calcId) {
      add({ order: 80, html: '<div class="dp-row dp-calc-row"><dt>Hesapla</dt><dd><div class="calc-embed" data-calc-embed="' + escHtml(calcId) + '"></div></dd></div>' });
    }
    rowsList.sort(function (a, b) { return a.order - b.order; });
    var rows = rowsList.map(function (r) { return r.html; }).join("");
    var wide = !!(info.image || (info.steps && info.steps.length) || (info.choice && info.choice.length > 160) || calcId);
    return {
      title: info.name || key,
      kind: kind,
      tagClass: tagClass,
      rows: rows,
      badges: termBadges(info),
      priority: info.priority || 3,
      wide: wide,
      foot: "Pratik değerler yetişkin acil pratiği içindir; laboratuvar referans aralıkları ve kurum protokolü değişebilir."
    };
  }

  function drugCardContent(el) {
    return drugCardContentForKey(el.getAttribute("data-drug") || el.textContent.trim(), el);
  }

  function drugCardContentForKey(key, ctxEl) {
    var k = normKey(key);
    var DRUGS = getDrugs();
    var kk = drugCanonicalKey(key);
    var info = (kk && DRUGS[kk]) || {
      name: k.charAt(0).toLocaleUpperCase("tr") + k.slice(1),
      brands: "Piyasa adları ve eşdeğer preparatlar ülkeye/formülere göre değişir.",
      routes: "—",
      forms: "—",
      note: "Bu etken madde için kayıtlı piyasa bilgisi yok; kullanım yolu ve dozu sayfadaki metne göre uygula."
    };
    var rows = "";
    var rich = info.html || (kk && window.ACIL_DRUG_RICH && window.ACIL_DRUG_RICH[kk]) || {};
    function drugRow(field, label, cls) {
      var html = rich[field] || (info[field] ? escHtml(info[field]).replace(/\n/g, "<br>") : "");
      return html ? rowHtmlRich(label, html, cls) : "";
    }
    rows += drugRow("brands", "Piyasa adları / muadiller", "dp-brands-row");
    rows += drugRow("routes", "Kullanım yolu", "dp-route-row");
    rows += drugRow("forms", "Doz formları", "dp-forms-row");
    rows += drugRow("choice", "Hangi durumda hangi ilaç?", "dp-choice-row");
    rows += drugRow("adult", "Yetişkin doz", "dp-adult-row");
    rows += drugRow("perKg", "Kilo başına doz", "dp-perkg-row");
    rows += drugRow("child", "Çocuk / yaş sınırı uyarıları", "dp-child-row");
    rows += drugRow("preg", "Gebelik / emzirme uyarıları", "dp-preg-row");
    rows += drugRow("avoid", "Kaçın / kontrendikasyon", "dp-avoid-row");
    rows += drugRow("side", "Yan etkiler", "dp-side-row");
    rows += drugRow("monitor", "İzlem / etkileşim", "dp-monitor-row");
    if (info.note) rows += drugRow("note", "Not", "dp-note-row");
    if (ctxEl) {
      var ctx = ctxFor(ctxEl);
      if (ctx) rows += rowHtml("Bu satırda", ctx, "dp-ctx-row");
    }
    var doseId = window.ACIL_CALC ? window.ACIL_CALC.doseDrugIdForTerm(k) : null;
    if (doseId) {
      rows += '<div class="dp-row dp-dose-row"><dt>Hesaplama</dt><dd><a class="rev-link" href="doz-hesaplama.html#dose-' + escHtml(doseId) + '">Doz hesaplama aracında aç →</a></dd></div>';
    }
    return {
      title: info.name || key,
      kind: "İlaç",
      tagClass: "",
      rows: rows,
      wide: !!(info.choice && info.choice.length > 140),
      foot: "Piyasa adları ve mg güçleri örnektir; güncel ruhsat ve hastane formülerini doğrula."
    };
  }

  function positionAtAnchor(card) {
    var el = card._anchor;
    if (!el || !document.body.contains(el) || card._state.moved || card._state.pinned) return;
    card.style.left = "0px";
    card.style.top = "0px";
    var pr = card.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    var m = 8;
    var left = Math.min(Math.max(m, r.left + r.width / 2 - pr.width / 2), Math.max(m, window.innerWidth - pr.width - m));
    var top = r.bottom + 8;
    if (pr.height > window.innerHeight - 2 * m) top = m;
    else if (top + pr.height > window.innerHeight - m) {
      var above = r.top - pr.height - 8;
      top = above >= m ? above : Math.max(m, window.innerHeight - pr.height - m);
    }
    card.style.left = Math.max(m, left) + "px";
    card.style.top = Math.max(m, top) + "px";
  }

  function clampCard(card) {
    if (card._state && card._state.resized) {
      var maxW = Math.max(120, window.innerWidth - 12);
      var maxH = Math.max(160, window.innerHeight - 12);
      if (card.offsetWidth > maxW) card.style.width = maxW + "px";
      if (card.offsetHeight > maxH) card.style.height = maxH + "px";
    }
    var r = card.getBoundingClientRect();
    var m = 6;
    var left = Math.min(Math.max(m, r.left), Math.max(m, window.innerWidth - r.width - m));
    var top = Math.min(Math.max(m, r.top), Math.max(m, window.innerHeight - Math.min(r.height, window.innerHeight - 2 * m) - m));
    card.style.left = left + "px";
    card.style.top = top + "px";
  }

  function closeInfoCard(card) {
    if (!card) return;
    if (card._trigger) card._trigger.setAttribute("aria-expanded", "false");
    if (card.parentNode) card.parentNode.removeChild(card);
    var i = INFO_CARDS.indexOf(card);
    if (i !== -1) INFO_CARDS.splice(i, 1);
  }

  function closeUnpinnedCards() {
    INFO_CARDS.slice().forEach(function (c) { if (!c._state.pinned) closeInfoCard(c); });
  }

  function makeDraggable(card) {
    var head = card.querySelector(".ip-head");
    var drag = null;
    head.addEventListener("pointerdown", function (e) {
      if (e.target.closest && e.target.closest("button")) return;
      var rect = card.getBoundingClientRect();
      card.style.left = rect.left + "px";
      card.style.top = rect.top + "px";
      drag = { x: e.clientX, y: e.clientY, left: rect.left, top: rect.top, id: e.pointerId };
      card._state.moved = true;
      card.classList.add("is-moved");
      try { head.setPointerCapture(e.pointerId); } catch (_) {}
      e.preventDefault();
    });
    head.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var rect = card.getBoundingClientRect();
      var m = 6;
      var maxLeft = Math.max(m, window.innerWidth - rect.width - m);
      var maxTop = Math.max(m, window.innerHeight - Math.min(rect.height, window.innerHeight - 2 * m) - m);
      var left = Math.min(Math.max(m, drag.left + e.clientX - drag.x), maxLeft);
      var top = Math.min(Math.max(m, drag.top + e.clientY - drag.y), maxTop);
      card.style.left = left + "px";
      card.style.top = top + "px";
    });
    function endDrag(e) {
      if (!drag) return;
      try { head.releasePointerCapture(e.pointerId); } catch (_) {}
      drag = null;
    }
    head.addEventListener("pointerup", endDrag);
    head.addEventListener("pointercancel", endDrag);
  }

  var CARD_FONT_PX = 13.12;
  var CARD_ZOOM_MIN = 0.7;
  var CARD_ZOOM_MAX = 1.8;
  var CARD_ZOOM_STEP = 0.1;

  function applyCardZoom(card, nextZoom) {
    var z = Math.round(Math.min(CARD_ZOOM_MAX, Math.max(CARD_ZOOM_MIN, nextZoom)) * 100) / 100;
    card._state.zoom = z;
    card.style.fontSize = (CARD_FONT_PX * z) + "px";
    var out = card.querySelector(".ip-zoom-val");
    if (out) out.textContent = Math.round(z * 100) + "%";
    if (!card._state.moved && !card._state.pinned) positionAtAnchor(card);
    else clampCard(card);
  }

  function makeResizable(card) {
    var handle = card.querySelector(".ip-resize");
    if (!handle) return;
    var drag = null;
    handle.addEventListener("pointerdown", function (e) {
      e.preventDefault();
      e.stopPropagation();
      var rect = card.getBoundingClientRect();
      drag = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height, id: e.pointerId, left: rect.left, top: rect.top };
      card._state.moved = true;
      card._state.resized = true;
      card.classList.add("is-moved", "is-resized");
      card.style.left = rect.left + "px";
      card.style.top = rect.top + "px";
      card.style.width = rect.width + "px";
      card.style.height = rect.height + "px";
      card.style.maxHeight = "none";
      try { handle.setPointerCapture(e.pointerId); } catch (_) {}
    });
    handle.addEventListener("pointermove", function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var m = 6;
      var minW = Math.min(270, window.innerWidth - 2 * m);
      var minH = 180;
      var maxW = Math.max(minW, window.innerWidth - drag.left - m);
      var maxH = Math.max(minH, window.innerHeight - drag.top - m);
      var w = Math.min(Math.max(minW, drag.w + e.clientX - drag.x), maxW);
      var h = Math.min(Math.max(minH, drag.h + e.clientY - drag.y), maxH);
      card.style.width = w + "px";
      card.style.height = h + "px";
    });
    function endDrag(e) {
      if (!drag) return;
      try { handle.releasePointerCapture(e.pointerId); } catch (_) {}
      drag = null;
    }
    handle.addEventListener("pointerup", endDrag);
    handle.addEventListener("pointercancel", endDrag);
  }

  function closeNestedCard(nest) {
    if (!nest) return;
    var trigger = nest._trigger;
    if (trigger) trigger.setAttribute("aria-expanded", "false");
    if (nest.parentNode) nest.parentNode.removeChild(nest);
    if (trigger && trigger.isConnected && trigger.focus) {
      try { trigger.focus(); } catch (e) {}
    }
  }

  function nestedCardHtml(content) {
    return '<div class="nest-head">' +
        '<span class="dp-tag ' + content.tagClass + '">' + escHtml(content.kind) + "</span>" +
        '<strong class="nest-title">' + escHtml(content.title) + (content.badges ? " " + content.badges : "") + "</strong>" +
        '<button type="button" class="nest-close" aria-label="İç kartı kapat" title="İç kartı kapat (Esc)">×</button>' +
      "</div>" +
      '<div class="nest-body"><dl class="dp-list">' + content.rows + "</dl>" +
        (content.foot ? '<div class="dp-foot">' + escHtml(content.foot) + "</div>" : "") +
      "</div>";
  }

  function openNestedCard(trigger, content) {
    if (!trigger || !content) return false;
    var host = trigger.closest(".ip-nest .nest-body") || trigger.closest(".ip-body");
    if (!host) return false;
    // aynı bağlantıya tekrar tıklanınca iç kartı kapat (toggle); farklı bağlantıda aynı seviyedeki eski iç kartı değiştir
    for (var i = 0; i < host.children.length; i++) {
      var ch = host.children[i];
      if (ch.classList && ch.classList.contains("ip-nest") && ch._trigger === trigger) { closeNestedCard(ch); return true; }
    }
    for (var j = host.children.length - 1; j >= 0; j--) {
      var old = host.children[j];
      if (old.classList && old.classList.contains("ip-nest")) {
        if (old._trigger) old._trigger.setAttribute("aria-expanded", "false");
        old.parentNode.removeChild(old);
      }
    }
    var nest = document.createElement("div");
    nest.className = "ip-nest";
    nest.setAttribute("role", "group");
    nest.setAttribute("aria-label", content.title + " iç kartı");
    if (content.priority) nest.setAttribute("data-prio", String(content.priority));
    nest._trigger = trigger;
    nest.innerHTML = nestedCardHtml(content);
    trigger.setAttribute("aria-expanded", "true");
    host.appendChild(nest);
    var closeBtn = nest.querySelector(".nest-close");
    if (closeBtn) closeBtn.addEventListener("click", function (e) {
      e.preventDefault(); e.stopPropagation(); closeNestedCard(nest);
    });
    if (window.ACIL_CALC && window.ACIL_CALC.mountAll) window.ACIL_CALC.mountAll(nest);
    bindCardRich(nest);
    try { nest.scrollIntoView({ block: "nearest", behavior: "smooth" }); } catch (e) {}
    if (closeBtn) setTimeout(function () { try { closeBtn.focus({ preventScroll: true }); } catch (e) {} }, 30);
    return true;
  }

  function bindCardRich(root) {
    function wire(el, kind) {
      el.setAttribute("tabindex", "0");
      el.setAttribute("role", "button");
      el.setAttribute("aria-expanded", "false");
      el.setAttribute("aria-label", el.textContent.trim() + (kind === "drug" ? " — ilaç bilgisi (iç kart)" : " — terim bilgisi (iç kart)"));
      function act(e) {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        if (ABBR_TIP) ABBR_TIP.hidden = true;
        var go = function () {
          var content = kind === "drug" ? drugCardContent(el) : termCardContent(el);
          if (!content) return;
          // Kart içindeki bağlantılar yeni pencere açmaz; bulundukları kartın içinde iç kart (matruşka) açar.
          if (!openNestedCard(el, content)) {
            openInfoCard(null, content, document.querySelector("#cmdBtn") || document.querySelector(".brand"));
          }
        };
        if (kind === "drug") ensureDrugData(el.getAttribute("data-drug") || el.textContent.trim(), go);
        else ensureTermData(el.getAttribute("data-term"), go);
      }
      el.addEventListener("click", act);
      el.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") act(e); });
    }
    Array.prototype.forEach.call(root.querySelectorAll(".hl-drug[data-drug]"), function (el) { wire(el, "drug"); });
    Array.prototype.forEach.call(root.querySelectorAll(".hl-term[data-term], .hl-crit[data-term], .hl-route[data-term]"), function (el) { wire(el, "term"); });
  }

  function openInfoCard(el, content, anchorOverride) {
    var anchor = anchorOverride || el || document.querySelector(".brand");
    var existing = null;
    if (el) INFO_CARDS.forEach(function (c) {
      if (!existing && c._trigger === el && !c._state.pinned && c._key === content.title + "|" + content.kind) existing = c;
    });
    if (existing) { closeInfoCard(existing); return; }
    INFO_CARDS.slice().forEach(function (c) { if (!c._state.pinned) closeInfoCard(c); });

    var card = document.createElement("div");
    card.className = "drug-pop info-pop" + (content.wide ? " wide" : "");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-label", content.title + " bilgi kartı");
    card._anchor = anchor;
    card._trigger = el || null;
    card._key = content.title + "|" + content.kind;
    card._state = { moved: false, pinned: false, zoom: 1, resized: false };
    card.style.zIndex = String(++INFO_Z);
    card.style.fontSize = CARD_FONT_PX + "px";
    card.innerHTML =
      '<div class="ip-head">' +
        '<span class="ip-grip" aria-hidden="true">⠿</span>' +
        '<span class="dp-tag ' + content.tagClass + '">' + escHtml(content.kind) + "</span>" +
        '<strong class="ip-title">' + escHtml(content.title) + (content.badges ? " " + content.badges : "") + "</strong>" +
        '<span class="ip-actions">' +
          '<button type="button" class="ip-btn ip-pin" aria-label="Kartı sabitle" aria-pressed="false" title="Sabitle (kart açık kalsın)">📌</button>' +
          '<button type="button" class="ip-btn ip-close" aria-label="Kartı kapat" title="Kapat">×</button>' +
        "</span>" +
      "</div>" +
      '<div class="ip-body">' +
        (content.html ? content.html : '<dl class="dp-list">' + content.rows + "</dl>") +
        (content.foot ? '<div class="dp-foot">' + escHtml(content.foot) + "</div>" : "") +
      "</div>" +
      '<div class="ip-bar">' +
        '<span class="ip-zoom" role="group" aria-label="Kart yakınlaştırma">' +
          '<button type="button" class="ip-zbtn ip-zoom-out" aria-label="Uzaklaştır" title="Uzaklaştır (Ctrl + tekerlek aşağı)">−</button>' +
          '<button type="button" class="ip-zoom-val" title="Yakınlaştırmayı %100 yap">100%</button>' +
          '<button type="button" class="ip-zbtn ip-zoom-in" aria-label="Yakınlaştır" title="Yakınlaştır (Ctrl + tekerlek yukarı)">+</button>' +
        "</span>" +
        '<span class="dp-hint">Başlıktan taşı · sağ alt köşeden boyutlandır</span>' +
      "</div>" +
      '<button type="button" class="ip-resize" aria-label="Kartı boyutlandır" title="Boyutlandırmak için çek"></button>';
    if (content.priority) card.setAttribute("data-prio", String(content.priority));
    document.body.appendChild(card);
    INFO_CARDS.push(card);
    if (el) el.setAttribute("aria-expanded", "true");
    if (window.ACIL_CALC && window.ACIL_CALC.mountAll) window.ACIL_CALC.mountAll(card);
    bindCardRich(card);

    var pinBtn = card.querySelector(".ip-pin");
    var closeBtn = card.querySelector(".ip-close");
    pinBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      card._state.pinned = !card._state.pinned;
      card.classList.toggle("is-pinned", card._state.pinned);
      pinBtn.classList.toggle("active", card._state.pinned);
      pinBtn.setAttribute("aria-pressed", card._state.pinned ? "true" : "false");
      pinBtn.title = card._state.pinned ? "Sabitlemeyi kaldır" : "Sabitle (kart açık kalsın)";
    });
    closeBtn.addEventListener("click", function (e) { e.stopPropagation(); closeInfoCard(card); });

    var zoomOut = card.querySelector(".ip-zoom-out");
    var zoomIn = card.querySelector(".ip-zoom-in");
    var zoomVal = card.querySelector(".ip-zoom-val");
    zoomOut.addEventListener("click", function (e) { e.stopPropagation(); applyCardZoom(card, card._state.zoom - CARD_ZOOM_STEP); });
    zoomIn.addEventListener("click", function (e) { e.stopPropagation(); applyCardZoom(card, card._state.zoom + CARD_ZOOM_STEP); });
    zoomVal.addEventListener("click", function (e) { e.stopPropagation(); applyCardZoom(card, 1); });
    card.addEventListener("wheel", function (e) {
      if (!e.ctrlKey) return;
      e.preventDefault();
      applyCardZoom(card, card._state.zoom + (e.deltaY < 0 ? CARD_ZOOM_STEP : -CARD_ZOOM_STEP));
    }, { passive: false });

    card.addEventListener("pointerdown", function () { card.style.zIndex = String(++INFO_Z); });
    card.addEventListener("click", function (e) { e.stopPropagation(); });
    makeDraggable(card);
    makeResizable(card);
    positionAtAnchor(card);
    Array.prototype.forEach.call(card.querySelectorAll("img"), function (img) {
      img.addEventListener("load", function () {
        if (!card._state.moved && !card._state.pinned) positionAtAnchor(card);
        else clampCard(card);
      });
    });
  }

  function wireInfoTrigger(el, kind) {
    if (el._acilTrigger) return;
    el._acilTrigger = true;
    el.setAttribute("tabindex", "0");
    el.setAttribute("role", "button");
    el.setAttribute("aria-expanded", "false");
    var label = el.textContent.trim();
    el.setAttribute("aria-label", label + (kind === "drug" ? " — ilaç bilgisi için tıkla" : " — ayrıntılı bilgi için tıkla"));
    function activate(e) {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      if (ABBR_TIP) ABBR_TIP.hidden = true;
      var go = function () {
        var content = kind === "drug" ? drugCardContent(el) : termCardContent(el);
        if (!content) return;
        openInfoCard(el, content);
      };
      if (kind === "drug") ensureDrugData(el.getAttribute("data-drug") || el.textContent.trim(), go);
      else ensureTermData(el.getAttribute("data-term"), go);
    }
    el.addEventListener("click", activate);
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") activate(e);
    });
    // Üzerine gelince / dokununca / odaklanınca veri dizinini önden yükle (tıklama beklemesin)
    var prefetched = false;
    function prefetch() {
      if (prefetched || !window.ACIL_LAZY) return;
      prefetched = true;
      try {
        if (kind === "drug") { if (!window.ACIL_DRUGS) window.ACIL_LAZY.drugs(); }
        else if (!window.ACIL_TERMS) window.ACIL_LAZY.terms();
      } catch (err) {}
    }
    el.addEventListener("pointerenter", prefetch, { passive: true, once: true });
    el.addEventListener("touchstart", prefetch, { passive: true, once: true });
    el.addEventListener("focus", prefetch, { once: true });
  }
  // Sayfadaki mevcut ve sonradan eklenen (ör. reçete rehberi kartı) renkli ilaç/terim bağlantılarını tıklanabilir yapar
  function bindInfoTriggers(root) {
    if (!root) root = document;
    Array.prototype.forEach.call(root.querySelectorAll(".hl-drug[data-drug]"), function (el) { wireInfoTrigger(el, "drug"); });
    Array.prototype.forEach.call(root.querySelectorAll(".hl-term[data-term], .hl-crit[data-term], .hl-route[data-term]"), function (el) { wireInfoTrigger(el, "term"); });
  }

  function initKeyCards() {
    document.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest("[data-key-card]") : null;
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      var tpl = document.getElementById(btn.getAttribute("data-key-card"));
      if (!tpl) return;
      var html = tpl.innerHTML;
      if (!html || !html.trim()) return;
      openInfoCard(btn, {
        title: "Hedefler / Kritik / Konsültasyon",
        kind: "Tedavi",
        tagClass: "",
        html: '<div class="key-card-html">' + html + "</div>",
        wide: true,
        foot: "Başlıktan taşı, sağ alt köşeden büyüt/küçült; 📌 ile sabitle."
      }, btn);
    });
  }

  function initInfoCards() {
    initKeyCards();
    bindInfoTriggers(document);
    if (window.ACIL_LAZY) window.ACIL_LAZY.idle(function () {
      if ($(".hl-drug[data-drug]") && !window.ACIL_DRUGS) window.ACIL_LAZY.drugs();
      if ($(".hl-term[data-term], .hl-crit[data-term], .hl-route[data-term]") && !window.ACIL_TERMS) window.ACIL_LAZY.terms();
    }, 2000);

    document.addEventListener("click", function (e) {
      if (e.target.closest && (e.target.closest(".info-pop") || e.target.closest("[data-term]") || e.target.closest("[data-drug]") || e.target.closest("[data-term-key]"))) return;
      closeUnpinnedCards();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      // Önce en içteki (son açılan) iç kartı kapat; iç kart kalmadıysa sabitlenmemiş üst kartları kapat.
      var nests = $$(".info-pop .ip-nest");
      if (nests.length) { e.preventDefault(); closeNestedCard(nests[nests.length - 1]); return; }
      closeUnpinnedCards();
    });
    window.addEventListener("scroll", function () {
      INFO_CARDS.forEach(function (c) { if (!c._state.moved && !c._state.pinned) positionAtAnchor(c); });
      if (ABBR_TIP) ABBR_TIP.hidden = true;
    }, { passive: true });
    window.addEventListener("resize", function () {
      INFO_CARDS.forEach(function (c) {
        if (!c._state.moved && !c._state.pinned) positionAtAnchor(c);
        else clampCard(c);
      });
    });
  }

  // ------------------------------------------------------------------ kısaltma açılımı: sadece üzerine gelince küçük ipucu
  function initAbbrTips() {
    function ensureTip() {
      if (!ABBR_TIP) {
        ABBR_TIP = document.createElement("div");
        ABBR_TIP.className = "abbr-tip";
        ABBR_TIP.setAttribute("role", "tooltip");
        ABBR_TIP.hidden = true;
        document.body.appendChild(ABBR_TIP);
      }
      return ABBR_TIP;
    }
    function show(el) {
      var txt = el.getAttribute("data-abbr");
      if (!txt) return;
      var tip = ensureTip();
      tip.textContent = txt;
      tip.hidden = false;
      tip.style.left = "0px";
      tip.style.top = "0px";
      var pr = tip.getBoundingClientRect();
      var r = el.getBoundingClientRect();
      var left = Math.min(Math.max(8, r.left + r.width / 2 - pr.width / 2), Math.max(8, window.innerWidth - pr.width - 8));
      var top = r.top - pr.height - 7;
      if (top < 6) top = r.bottom + 7;
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    }
    function hide() { if (ABBR_TIP) ABBR_TIP.hidden = true; }
    function targetOf(e) { return e.target && e.target.closest ? e.target.closest("[data-abbr]") : null; }
    document.addEventListener("mouseover", function (e) { var el = targetOf(e); if (el) show(el); });
    document.addEventListener("mouseout", function (e) { var el = targetOf(e); if (el && !(e.relatedTarget && el.contains(e.relatedTarget))) hide(); });
    document.addEventListener("focusin", function (e) { var el = targetOf(e); if (el) show(el); });
    document.addEventListener("focusout", function (e) { if (targetOf(e)) hide(); });
    document.addEventListener("click", function (e) { if (targetOf(e)) hide(); });
    window.addEventListener("scroll", hide, { passive: true });
  }

  window.ACIL_UI = {
    openTermKey: function (key, anchor) {
      var anchorEl = anchor || document.querySelector("#cmdBtn") || document.querySelector(".brand");
      ensureTermData(key, function () {
        var content = termCardContentForKey(key);
        if (!content) return;
        openInfoCard(null, content, anchorEl);
      });
      return true;
    },
    openDrugKey: function (key, anchor) {
      var anchorEl = anchor || document.querySelector("#cmdBtn") || document.querySelector(".brand");
      ensureDrugData(key, function () {
        var content = drugCardContentForKey(key, null);
        if (!content) return;
        openInfoCard(null, content, anchorEl);
      });
      return true;
    },
    // Sayfa içindeki herhangi bir tetikleyiciden (ör. reçete rehberi ilaç düğmesi) içerik kartı açar
    openHtmlCard: function (trigger, content, anchor) {
      if (!content) return false;
      openInfoCard(trigger || null, content, anchor || trigger || null);
      return true;
    },
    // Sonradan HTML'e eklenen renkli terim/ilaç bağlantılarını (data-term / data-drug) tıklanabilir karta bağlar
    bindTriggers: bindInfoTriggers
  };

  initInfoCards();
  initAbbrTips();

  if (document.readyState === "complete") {
    initSearch();
  } else {
    document.addEventListener("DOMContentLoaded", initSearch);
  }
})();

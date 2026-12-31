/* Acil Hekimliği service worker — otomatik üretildi */
const CACHE_NAME = "acil-3badf1fd27eb";
const LAST_UPDATE = "2026-12-31";
const CORE = ["./arama.html","./doz-hesaplama.html","./hesaplamalar.html","./index.html","./order-recete.html","./recete-rehberi.html","./siklik.html","./terimler.html","./triyaj.html","./assets/acil-calc.js","./assets/acil-disease-ai.js","./assets/acil-doses.js","./assets/acil-hizli-karar.js","./assets/acil-index.js","./assets/acil-interaction-page.js","./assets/acil-interactions.js","./assets/acil-lazy.js","./assets/acil-recete-rehberi.js","./assets/acil-rx-page.js","./assets/acil-terms-page.js","./assets/acil-triage-rules.js","./assets/acil-triyaj.js","./assets/acil-types-ui.js","./assets/acil-ui.js","./assets/acil.css","./assets/acil.js","./assets/gorsel/ekg-af.svg","./assets/gorsel/ekg-atriyal-flutter.svg","./assets/gorsel/ekg-av-blok.svg","./assets/gorsel/ekg-sinus.svg","./assets/gorsel/ekg-stemi-anterior.svg","./assets/gorsel/ekg-stemi-inferior.svg","./assets/gorsel/ekg-stemi-lateral.svg","./assets/gorsel/ekg-stemi-posterior.svg","./assets/gorsel/ekg-stemi-sag-ventrikul.svg","./assets/gorsel/ekg-stemi.svg","./assets/gorsel/ekg-svt.svg","./assets/gorsel/ekg-torsades.svg","./assets/gorsel/ekg-vf.svg","./assets/gorsel/ekg-vt.svg","./assets/gorsel/ekg-wpw.svg","./assets/gorsel/islem-defibrilasyon.svg","./assets/gorsel/islem-igne-dekompresyon.svg","./assets/gorsel/islem-intraosseoz.svg","./assets/gorsel/islem-perikardiyosentez.svg","./assets/gorsel/islem-senkron-kardiyoversiyon.svg","./assets/gorsel/islem-tup-torakostomi.svg","./assets/gorsel/ortopedi-acik-kirik-ilk-yonetim.svg","./assets/gorsel/ortopedi-ayak-bilegi-kirigi-redüksiyon.svg","./assets/gorsel/ortopedi-dirsek-cikigi-redüksiyon.svg","./assets/gorsel/ortopedi-distal-radius-kirigi-redüksiyon.svg","./assets/gorsel/ortopedi-diz-cikigi-redüksiyon.svg","./assets/gorsel/ortopedi-femur-kirigi-traksiyon.svg","./assets/gorsel/ortopedi-kalca-cikigi-redüksiyon.svg","./assets/gorsel/ortopedi-kompartman-sendromu-fasyotomi.svg","./assets/gorsel/ortopedi-omuz-cikigi-redüksiyon.svg","./assets/gorsel/ortopedi-pelvik-kirik-stabilizasyon.svg","./assets/gorsel/ortopedi-suprakondiler-humerus-kirigi-redüksiyon.svg","./assets/gorsel/tip-aort-diseksiyonu.svg","./assets/icon-192.png","./assets/icon-512.png","./assets/icon.svg","./assets/og-image.png","./manifest.webmanifest"];
const PAGES = ["./etkilesim.html","./gorsel-rehberler.html","./h-aaa_rupturu.html","./h-acik_kirik.html","./h-adrenal_kriz.html","./h-af.html","./h-ajitasyon_saldirganlik.html","./h-akatizi.html","./h-akrep_sokmasi.html","./h-akut_apandisit.html","./h-akut_bobrek_hasari.html","./h-akut_dag_hastaligi.html","./h-akut_distoni.html","./h-akut_divertikulit.html","./h-akut_ekstremite_iskemisi.html","./h-akut_gastroenterit.html","./h-akut_glokom.html","./h-akut_hepatit.html","./h-akut_idrar_retansiyonu.html","./h-akut_kalp_yetmezligi.html","./h-akut_kolanjit.html","./h-akut_kolesistit.html","./h-akut_otitis_media.html","./h-akut_pankreatit.html","./h-akut_psikoz.html","./h-akut_pyelonefrit.html","./h-akut_urtiker.html","./h-alkol_yoksunlugu.html","./h-alt_gis_kanama.html","./h-anafilaksi.html","./h-ani_isitme_kaybi.html","./h-anjiyoodem.html","./h-antikolinerjik.html","./h-aort_diseksiyonu.html","./h-ards.html","./h-asil_rupturu.html","./h-asit_baz_bozuklugu.html","./h-asit_sbp.html","./h-astim.html","./h-atesli_cocuk.html","./h-atesli_nobet.html","./h-ayak_bilegi_burkulmasi.html","./h-ayak_bilegi_kirigi.html","./h-bakteriyel_menenjit.html","./h-basit_sistit.html","./h-batin_travmasi.html","./h-bel_agrisi.html","./h-benzodiazepin.html","./h-beta_blokor.html","./h-bilinc_bozuklugu.html","./h-bocek_isirigi.html","./h-bogulma.html","./h-bppv.html","./h-bradikardi.html","./h-bronsiyolit.html","./h-bruselloz.html","./h-cauda_equina.html","./h-cdiff_kolit.html","./h-cocuk_astimi.html","./h-cocuk_dehidratasyonu.html","./h-cocuk_istismari.html","./h-cocuk_sepsisi.html","./h-cocuk_status_epileptikus.html","./h-dekompresyon_hastaligi.html","./h-deliryum.html","./h-demir.html","./h-deri_apsesi.html","./h-digoksin.html","./h-dirsek_cikigi.html","./h-dis_apsesi.html","./h-dis_avulsiyonu.html","./h-dismenore.html","./h-distal_radius_kirigi.html","./h-diyaliz_acilleri.html","./h-diz_cikigi.html","./h-dka.html","./h-donma.html","./h-dress.html","./h-dusuk_abortus.html","./h-dvt.html","./h-eklampsi.html","./h-ektopik_gebelik.html","./h-elektrik_yildirim.html","./h-ensefalit.html","./h-epididimit.html","./h-epiglottit.html","./h-epistaksis.html","./h-etilen_glikol.html","./h-femur_kirigi.html","./h-fournier_gangreni.html","./h-fulminan_karaciger_yetmezligi.html","./h-gbs.html","./h-gebelikte_travma.html","./h-gerilim_bas_agrisi.html","./h-globe_rupturu.html","./h-gut_artriti.html","./h-hellp.html","./h-hematuri.html","./h-hemoptizi.html","./h-hepatik_ensefalopati.html","./h-herpes_zoster.html","./h-hhs.html","./h-hiperemezis_gravidarum.html","./h-hiperkalemi.html","./h-hiperkalsemi.html","./h-hipernatremi.html","./h-hipertansif_acil.html","./h-hiphema.html","./h-hipoglisemi.html","./h-hipokalemi.html","./h-hipokalsemi.html","./h-hiponatremi.html","./h-hipotermi.html","./h-hiv_pep.html","./h-humerus_kirigi.html","./h-ilk_nobet.html","./h-impetigo.html","./h-influenza_covid.html","./h-intihar_riski.html","./h-intraabdominal_apse.html","./h-intrakraniyal_hemoraji.html","./h-invajinasyon.html","./h-iskemik_inme.html","./h-kafa_travmasi.html","./h-kalca_kirigi.html","./h-kalsiyum_kanal_blokoru.html","./h-karbonmonoksit.html","./h-kardiyak_arrest.html","./h-kardiyak_tamponad.html","./h-katatoni.html","./h-kimyasal_goz_yanigi.html","./h-kkka.html","./h-koah.html","./h-kompartman_sendromu.html","./h-kord_prolapsusu.html","./h-korneal_yabanci_cisim_abrasyon.html","./h-krup.html","./h-kucuk_yanik.html","./h-kuduz_profilaksisi.html","./h-lityum.html","./h-lyme.html","./h-manik_epizod.html","./h-mantar_zehirlenmesi.html","./h-masif_hemotoraks.html","./h-mekanik_barsak_obstruksiyonu.html","./h-metanol.html","./h-methemoglobinemi.html","./h-mezenterik_iskemi.html","./h-migren.html","./h-miksedem_komasi.html","./h-minor_yara_laserasyon.html","./h-myastenik_kriz.html","./h-nekrotizan_fasiit.html","./h-noroleptik_malign_sendrom.html","./h-notropenik_ates.html","./h-nstemi.html","./h-omuz_cikigi.html","./h-omuz_distosisi.html","./h-opioid.html","./h-opioid_yoksunlugu.html","./h-orbital_selulit.html","./h-organofosfat.html","./h-over_torsiyonu.html","./h-panik_atak.html","./h-paralitik_ileus.html","./h-parasetamol.html","./h-pelvik_kirik.html","./h-peptik_ulser_perforasyonu.html","./h-perianal_apse.html","./h-periferik_yuz_felci.html","./h-perikardit.html","./h-peritonsiller_apse.html","./h-pilor_stenozu.html","./h-plasenta_ablasyonu.html","./h-plasenta_previa.html","./h-pnomoni.html","./h-postpartum_kanama.html","./h-pprom.html","./h-preeklampsi.html","./h-preterm_eylem.html","./h-priapizm.html","./h-prostatit.html","./h-pulmoner_emboli.html","./h-rabdomiyoliz.html","./h-renal_kolik.html","./h-retina_dekolmani.html","./h-salisilat.html","./h-santral_retinal_arter_tikanikligi.html","./h-santral_vertigo.html","./h-selulit.html","./h-senkop.html","./h-sepsis.html","./h-septik_abortus.html","./h-septik_artrit.html","./h-serotonin_sendromu.html","./h-sicak_bitkinligi.html","./h-sicak_carpmasi.html","./h-sitma.html","./h-siyanur.html","./h-sjs_ten.html","./h-skafoid_kirigi.html","./h-sok.html","./h-solunum_yetmezligi.html","./h-spinal_kord_yaralanmasi.html","./h-spontan_pnomotoraks.html","./h-status_epileptikus.html","./h-stemi.html","./h-strangule_herni.html","./h-subaraknoid_kanama.html","./h-suprakondiler_humerus_kirigi.html","./h-svt.html","./h-tansiyon_pnomotoraks.html","./h-tca.html","./h-testis_torsiyonu.html","./h-tetanoz.html","./h-tia.html","./h-tiroid_firtinasi.html","./h-travmali_hasta.html","./h-tuberkuloz.html","./h-tularemi.html","./h-ust_gis_kanama.html","./h-ust_solunum_yolu_enfeksiyonu.html","./h-uveit.html","./h-vestibular_norit.html","./h-vt_vf.html","./h-yabanci_cisim_aspirasyonu.html","./h-yanik.html","./h-yelken_gogus.html","./h-yenidogan_atesi.html","./h-yilan_isirigi.html","./h-yuksek_irtifa_odemi.html","./h-yuksek_irtifa_pulmoner_odemi.html","./hizli-karar.html","./kat-cerrahi.html","./kat-cevresel.html","./kat-dis_deri.html","./kat-endokrin.html","./kat-enfeksiyon.html","./kat-gastrointestinal.html","./kat-kadin_dogum.html","./kat-kardiyovaskuler.html","./kat-kbb_goz.html","./kat-kritik.html","./kat-norolojik.html","./kat-ortopedi.html","./kat-pediatri.html","./kat-psikiyatri.html","./kat-renal.html","./kat-solunum.html","./kat-toksikoloji.html","./kat-travma.html","./kat-yesil.html"];
const SW_INFO = { total: PAGES.length, done: 0, running: false, finished: false, updated: LAST_UPDATE };
function addSafe(cache, url) {
  return fetch(url, { cache: "no-cache" }).then(function (resp) {
    if (resp && resp.ok) return cache.put(url, resp);
  }).catch(function () {});
}
function broadcast(type) {
  self.clients.matchAll({ includeUncontrolled: true, type: "window" }).then(function (clients) {
    clients.forEach(function (c) { try { c.postMessage({ type: type, info: SW_INFO }); } catch (e) {} });
  }).catch(function () {});
}
function seedPages() {
  if (SW_INFO.running || SW_INFO.finished) return Promise.resolve();
  SW_INFO.running = true;
  broadcast("acil-sw-progress");
  return caches.open(CACHE_NAME).then(function (cache) {
    const queue = PAGES.slice();
    if (!queue.length) { SW_INFO.running = false; SW_INFO.finished = true; broadcast("acil-sw-done"); return; }
    function worker() {
      if (!queue.length) return Promise.resolve();
      const url = queue.shift();
      return cache.match(url).then(function (hit) { return hit ? null : addSafe(cache, url); }).then(function () {
        SW_INFO.done++;
        if (SW_INFO.done % 5 === 0 || !queue.length) broadcast("acil-sw-progress");
        return worker();
      });
    }
    const workers = [];
    for (let i = 0; i < 4; i++) workers.push(worker());
    return Promise.all(workers);
  }).then(function () {
    SW_INFO.running = false; SW_INFO.finished = true;
    broadcast("acil-sw-done");
  }).catch(function () { SW_INFO.running = false; });
}
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      Promise.all(CORE.map((u) => addSafe(cache, u)))
    ).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME && k.indexOf("acil-") === 0).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => { seedPages(); })
      .catch(function () {})
  );
});
self.addEventListener("message", function (event) {
  const d = event.data || {};
  if (d.type === "acil-sw-status") {
    try { event.source && event.source.postMessage({ type: "acil-sw-progress", info: SW_INFO }); } catch (e) {}
  } else if (d.type === "acil-seed-all") {
    SW_INFO.finished = false;
    seedPages();
  }
});
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (url.origin !== location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((cached) => {
      if (cached) return cached;
      return fetch(event.request).then((resp) => {
        if (resp && resp.ok && (url.pathname.endsWith(".html") || url.pathname.indexOf("/assets/") !== -1 || url.pathname.endsWith(".webmanifest"))) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return resp;
      }).catch(() => {
        if (event.request.mode === "navigate") return caches.match("./index.html");
        return caches.match("./index.html");
      });
    })
  );
});

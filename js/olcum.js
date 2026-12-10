/* Google etiketi: Google Ads dönüşümleri + GA4 tıklama ölçümü (telefon, WhatsApp, Haritalar) */
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }
gtag("js", new Date());
(function(){
  var GA4 = "G-5ZTY5WMDF3";   /* GA4 ölçüm kimliği (G-XXXXXXXXXX); boşsa GA4 yüklenmez */
  var DONUSUM = {
    tel: "AW-17774442106/lQhOCNr748EdEPrswZtC",   /* Telefon tıklaması */
    wa:  "AW-17774442106/RtSKCN3748EdEPrswZtC"    /* WhatsApp tıklaması */
  };

  if (GA4) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA4;
    document.head.appendChild(s);
    gtag("config", GA4);
  }

  /* Tıklanan bağlantının sayfadaki yeri: ust_menu, sabit_cubuk, altbilgi ya da bölüm adı */
  function konum(a){
    if (a.closest("nav.sabit")) return "sabit_cubuk";
    if (a.closest("header")) return "ust_menu";
    if (a.closest("footer")) return "altbilgi";
    var b = a.closest("section");
    if (!b) return "diger";
    return b.id || (b.className.split(" ")[0]) || "bolum";
  }

  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var h = a.getAttribute("href");
    var tur = /^tel:/i.test(h) ? "tel" : /^https:\/\/wa\.me\//i.test(h) ? "wa"
            : /^https:\/\/maps\.google\.com\//i.test(h) ? "harita" : null;
    if (!tur) return;
    if (DONUSUM[tur]) gtag("event", "conversion", { send_to: DONUSUM[tur], transport_type: "beacon" });
    if (GA4) gtag("event", { tel: "telefon_tiklama", wa: "whatsapp_tiklama", harita: "harita_tiklama" }[tur], {
      send_to: GA4,
      tiklama_yeri: konum(a),
      buton: a.id || (a.innerText || a.textContent || "").replace(/\s+/g, " ").trim().slice(0, 40),
      transport_type: "beacon"
    });
  }, true);
})();

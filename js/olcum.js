/* Google etiketi ve Google Ads dönüşüm ölçümü (telefon ve WhatsApp tıklamaları) */
window.dataLayer = window.dataLayer || [];
function gtag(){ dataLayer.push(arguments); }
gtag("js", new Date());
(function(){
  var DONUSUM = {
    tel: "AW-17774442106/lQhOCNr748EdEPrswZtC",   /* Telefon tıklaması */
    wa:  "AW-17774442106/RtSKCN3748EdEPrswZtC"    /* WhatsApp tıklaması */
  };
  document.addEventListener("click", function(e){
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var h = a.getAttribute("href");
    var hedef = /^tel:/i.test(h) ? DONUSUM.tel : (/^https:\/\/wa\.me\//i.test(h) ? DONUSUM.wa : null);
    if (hedef) gtag("event", "conversion", { send_to: hedef, transport_type: "beacon" });
  }, true);
})();

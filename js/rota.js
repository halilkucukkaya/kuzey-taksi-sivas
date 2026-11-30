"use strict";
/* Ücret hesaplayıcı, güzergâh panosu ve km kaydırıcısı.
   Veri: sayfadaki #rota-veri (OSRM / OpenStreetMap yol mesafeleri, önceden hesaplandı). */
(function(){
  var kaynak = document.getElementById("rota-veri");
  if (!kaynak) return;
  var V;
  try { V = JSON.parse(kaynak.textContent); } catch (e) { return; }
  if (!V || !V.tarife || !Array.isArray(V.noktalar)) return;
  var T = V.tarife;
  var sira = {}; V.noktalar.forEach(function(n, i){ sira[n.id] = i; });
  var WA = "https://wa.me/905532450454?text=";

  function ucret(km){ return Math.max(T.asgari, Math.round((T.acilis + T.km * km) / 10) * 10); }
  function tl(n){ return n.toLocaleString("tr-TR"); }
  function ondalik(k){ return k.toLocaleString("tr-TR", {minimumFractionDigits: 1, maximumFractionDigits: 1}); }
  function $(id){ return document.getElementById(id); }

  var nereden = $("nereden"), nereye = $("nereye"), tutar = $("tutar");
  if (!nereden || !nereye) return;
  var azalt = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var gosterilen = null, anim = 0, duyuru = $("metre-duyuru"), ilk = true;
  /* Ekran okuyucuya sayan rakamlar yerine tek bir özet söylenir (sayfa açılışında değil, seçim değişince) */
  function duyur(m){ if (duyuru && !ilk) duyuru.textContent = m; }

  /* Taksimetre gibi sayarak artan ücret */
  function say(hedef){
    cancelAnimationFrame(anim);
    var bas = gosterilen == null ? hedef : gosterilen, t0 = performance.now(), sure = 600;
    if (azalt || bas === hedef) { yaz(hedef); return; }
    (function adim(t){
      var p = Math.min(1, (t - t0) / sure), e = 1 - Math.pow(1 - p, 3);
      yaz(Math.round((bas + (hedef - bas) * e) / 10) * 10);
      if (p < 1) anim = requestAnimationFrame(adim); else yaz(hedef);
    })(t0);
  }
  function yaz(n){
    gosterilen = n;
    tutar.classList.remove("metin");
    tutar.textContent = tl(n);
    var pb = document.createElement("span"); pb.className = "pb"; pb.textContent = "₺";
    tutar.appendChild(pb);
  }

  function hesapla(){
    var a = nereden.value, b = nereye.value, i = sira[a], j = sira[b];
    if (i == null || j == null) return;
    var na = V.noktalar[i], nb = V.noktalar[j];
    var km = V.km[i][j], dk = V.dk[i][j];
    var ad = function(n){ return n.id === "meydan" ? "Sivas merkez" : n.kisa; };
    var mesaj = "Merhaba, " + ad(na) + " → " + ad(nb) + " için taksi istiyorum.";
    if (a === b) {
      cancelAnimationFrame(anim); gosterilen = null;
      tutar.classList.add("metin"); tutar.textContent = "Farklı bir varış seçin";
      $("mesafe").textContent = "0"; $("sure").textContent = "0 dk"; $("dokum").textContent = "";
      mesaj = "Merhaba, taksi istiyorum.";
      duyur("Nereden ve nereye aynı. Farklı bir varış seçin.");
    } else if (na.sehir && nb.sehir) {
      say(ucret(km));
      $("mesafe").textContent = ondalik(km); $("sure").textContent = dk + " dk";
      $("dokum").textContent = (T.acilis + T.km * km < T.asgari)
        ? "Kısa mesafe: indi-bindi ücreti " + T.asgari + " ₺ uygulanır."
        : T.acilis + " ₺ açılış + " + ondalik(km) + " km × " + T.km + " ₺";
      mesaj += " Sitede tahmini ücret " + tl(ucret(km)) + " ₺ görünüyor.";
      duyur(ad(na) + " – " + ad(nb) + ": tahmini ücret " + tl(ucret(km)) + " lira, " + ondalik(km) + " kilometre, yaklaşık " + dk + " dakika.");
    } else {
      cancelAnimationFrame(anim); gosterilen = null;
      tutar.classList.add("metin"); tutar.textContent = "Fiyat önceden bildirilir";
      $("mesafe").textContent = km >= 100 ? Math.round(km) : ondalik(km);
      $("sure").textContent = dk >= 60 ? Math.floor(dk / 60) + " sa" + (dk % 60 ? " " + dk % 60 + " dk" : "") : dk + " dk";
      $("dokum").textContent = "Şehirlerarası yolculukta ücret taksimetreyle değil, yola çıkmadan konuşularak belirlenir.";
      mesaj = "Merhaba, " + ad(na) + " → " + ad(nb) + " yolculuğu için fiyat almak istiyorum.";
      duyur(ad(na) + " – " + ad(nb) + ": " + $("mesafe").textContent + " kilometre, yaklaşık " + $("sure").textContent + ". Fiyat önceden bildirilir.");
    }
    $("metre-wa").href = WA + encodeURIComponent(mesaj);
    document.querySelectorAll(".hizli button").forEach(function(b2){
      b2.setAttribute("aria-pressed", String(a === "meydan" && b2.getAttribute("data-b") === b));
    });
  }

  function sec(a, b, kaydir){
    if (a && sira[a] != null) nereden.value = a;
    if (b && sira[b] != null) nereye.value = b;
    hesapla();
    if (kaydir) {
      var m = $("metre"), r = m.getBoundingClientRect();
      if (r.top < 70 || r.bottom > innerHeight) m.scrollIntoView({behavior: azalt ? "auto" : "smooth", block: "center"});
    }
  }

  nereden.addEventListener("change", hesapla);
  nereye.addEventListener("change", hesapla);
  $("takas").addEventListener("click", function(){ sec(nereye.value, nereden.value); });
  document.querySelectorAll(".hizli button").forEach(function(b){
    b.addEventListener("click", function(){ sec("meydan", b.getAttribute("data-b")); });
  });
  /* Pano satırları, ilçe listesi ve alt bilgi bağlantıları: hesaplayıcıya taşı */
  document.addEventListener("click", function(e){
    var l = e.target.closest && e.target.closest("a[data-a][data-b]");
    if (!l) return;
    e.preventDefault();
    sec(l.getAttribute("data-a"), l.getAttribute("data-b"), true);
    if (history.replaceState) history.replaceState(null, "", "#hesapla");
  });
  hesapla(); ilk = false;

  /* Güzergâh sekmeleri (ok tuşlarıyla da gezilebilir) */
  var sekmeler = Array.prototype.slice.call(document.querySelectorAll('.sekmeler [role="tab"]'));
  function sekmeAc(s, odak){
    sekmeler.forEach(function(x){
      var ac = x === s;
      x.setAttribute("aria-selected", String(ac));
      x.tabIndex = ac ? 0 : -1;
      $(x.getAttribute("aria-controls")).hidden = !ac;
    });
    if (odak) s.focus();
  }
  sekmeler.forEach(function(s, i){
    s.addEventListener("click", function(){ sekmeAc(s); });
    s.addEventListener("keydown", function(e){
      var y = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (y) { e.preventDefault(); sekmeAc(sekmeler[(i + y + sekmeler.length) % sekmeler.length], true); }
    });
  });

  /* Kilometre kaydırıcısı */
  var k = $("km-kaydir"), ks = $("km-sonuc");
  if (k && ks) {
    var guncelle = function(){
      var km = parseFloat(k.value);
      ks.replaceChildren();
      var b = document.createElement("b"); b.textContent = "≈ " + tl(ucret(km)) + " ₺";
      var s = document.createElement("span"); s.textContent = ondalik(km).replace(",0", "") + " km yolculuk";
      ks.appendChild(b); ks.appendChild(s);
    };
    k.addEventListener("input", guncelle); guncelle();
  }

  /* Gezi kaydırma okları */
  var g = $("gezi-izgara");
  function kay(y){ g.scrollBy({left: y * Math.min(g.clientWidth * .9, 680), behavior: azalt ? "auto" : "smooth"}); }
  if (g && $("gezi-geri")) {
    $("gezi-geri").addEventListener("click", function(){ kay(-1); });
    $("gezi-ileri").addEventListener("click", function(){ kay(1); });
  }
})();

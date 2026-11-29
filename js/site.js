"use strict";
/* Galeri: büyütülmüş görünüm (lightbox) */
(function(){
  var isik = document.getElementById("isik"), isikImg = document.getElementById("isik-img");
  if (!isik) return;
  document.querySelectorAll("#galeri-izgara a").forEach(function(a){
    a.addEventListener("click", function(e){ e.preventDefault(); isikImg.src = a.getAttribute("href"); isikImg.alt = (a.querySelector("img")||{}).alt || ""; isik.classList.add("acik"); });
  });
  var BOS = isikImg.getAttribute("src");
  function kapat(){ isik.classList.remove("acik"); isikImg.src = BOS; }
  isik.addEventListener("click", kapat);
  document.addEventListener("keydown", function(e){ if (e.key === "Escape") kapat(); });
})();

/* Sivas Merkez hava durumu – Open-Meteo (ücretsiz, anahtarsız) */
(function(){
  var KOD = {
    0:["☀️","Açık"],1:["🌤️","Az bulutlu"],2:["⛅","Parçalı bulutlu"],3:["☁️","Kapalı"],
    45:["🌫️","Sisli"],48:["🌫️","Kırağılı sis"],
    51:["🌦️","Hafif çisenti"],53:["🌦️","Çisenti"],55:["🌧️","Yoğun çisenti"],
    56:["🌧️","Dondurucu çisenti"],57:["🌧️","Dondurucu çisenti"],
    61:["🌧️","Hafif yağmur"],63:["🌧️","Yağmurlu"],65:["🌧️","Kuvvetli yağmur"],
    66:["🌧️","Dondurucu yağmur"],67:["🌧️","Dondurucu yağmur"],
    71:["🌨️","Hafif kar"],73:["🌨️","Karlı"],75:["❄️","Yoğun kar"],77:["🌨️","Kar taneleri"],
    80:["🌦️","Sağanak"],81:["🌧️","Sağanak yağmur"],82:["⛈️","Şiddetli sağanak"],
    85:["🌨️","Kar sağanağı"],86:["❄️","Yoğun kar sağanağı"],
    95:["⛈️","Gök gürültülü"],96:["⛈️","Dolulu fırtına"],99:["⛈️","Dolulu fırtına"]
  };
  var GUN = ["Paz","Pzt","Sal","Çar","Per","Cum","Cmt"];
  var url = "https://api.open-meteo.com/v1/forecast?latitude=39.7477&longitude=37.0179"
    + "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m"
    + "&hourly=temperature_2m,weather_code,precipitation_probability,is_day"
    + "&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=Europe%2FIstanbul&forecast_days=5";
  function $(id){return document.getElementById(id)}
  fetch(url).then(function(r){return r.json()}).then(function(d){
    var c = d.current, k = KOD[c.weather_code] || ["🌡️",""];
    $("hava-ikon").textContent = k[0];
    $("hava-derece").textContent = Math.round(c.temperature_2m) + "°";
    $("hava-durum").textContent = k[1];
    $("hava-his").textContent = Math.round(c.apparent_temperature) + "°";
    $("hava-nem").textContent = c.relative_humidity_2m + "%";
    $("hava-ruzgar").textContent = Math.round(c.wind_speed_10m) + " km/s";
    $("hava-saat").textContent = "Güncelleme " + c.time.slice(11,16);
    var html = "";
    d.daily.time.forEach(function(t,i){
      var g = i === 0 ? "Bugün" : GUN[new Date(t + "T12:00:00").getDay()];
      var kk = KOD[d.daily.weather_code[i]] || ["🌡️",""];
      html += '<div class="gun">' + g + '<span>' + kk[0] + '</span><b>' + Math.round(d.daily.temperature_2m_max[i]) + '°</b> / ' + Math.round(d.daily.temperature_2m_min[i]) + '°</div>';
    });
    $("hava-gunler").innerHTML = html;
    /* Saatlik: şu anki saatten itibaren 12 saat */
    var h = d.hourly, bas = c.time.slice(0,13), i0 = Math.max(0, h.time.findIndex(function(t){return t.slice(0,13) === bas}));
    var sh = "";
    for (var j = i0; j < Math.min(i0 + 12, h.time.length); j++) {
      var hk = KOD[h.weather_code[j]] || ["🌡️",""], ik = hk[0];
      if (!h.is_day[j] && h.weather_code[j] <= 1) ik = "🌙";
      var y = h.precipitation_probability[j];
      sh += '<div class="saat' + (j === i0 ? ' simdi' : '') + '" title="' + hk[1] + '">' + (j === i0 ? "Şimdi" : String(h.time[j]).slice(11,16).replace(/[^0-9:]/g, ""))
        + '<span>' + ik + '</span><b>' + Math.round(h.temperature_2m[j]) + '°</b><i>' + (y >= 20 ? "💧" + Math.round(y) + "%" : "") + '</i></div>';
    }
    $("hava-saatlik").innerHTML = sh;
    /* Yağış, kar, sis veya dondurucu soğukta taksi çağrısı göster */
    if (c.weather_code >= 45 || c.apparent_temperature <= 0) $("hava-uyari").style.display = "block";
  }).catch(function(){
    $("hava-durum").textContent = "Hava durumu şu an alınamadı";
  });
})();

/* Sivas haberleri: yerel gazetelerin WordPress API'si (resimli), sırayla denenir; hiçbiri olmazsa Google Haberler (resimsiz).
   Güvenlik: dış kaynaktan gelen hiçbir veri HTML olarak yorumlanmaz; öğeler DOM API'siyle kurulur, bağlantılar yalnızca https olabilir. */
(function(){
  var liste = document.getElementById("haberler"), tumu = document.getElementById("haber-tumu"), ADET = 5;
  if (!liste) return;
  function metin(s){ var d = new DOMParser().parseFromString(String(s || ""), "text/html"); return (d.body.textContent || "").trim(); }
  function guvenli(u){ try { var x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch (e) { return ""; } }
  function zaman(d){
    if (isNaN(d)) return "";
    var dk = Math.round((Date.now() - d) / 60000);
    if (dk < 60) return Math.max(dk,1) + " dk önce";
    if (dk < 1440) return Math.round(dk/60) + " saat önce";
    return d.toLocaleDateString("tr-TR",{day:"numeric",month:"long"});
  }
  function el(etiket, sinif, yazi){ var e = document.createElement(etiket); if (sinif) e.className = sinif; if (yazi != null) e.textContent = yazi; return e; }
  function ikon(){ return el("span", "h-yok", "📰"); }
  function ciz(ogeler){
    var parca = document.createDocumentFragment();
    ogeler.slice(0, ADET).forEach(function(h){
      var li = el("li"), a = el("a");
      a.href = h.link || tumu.href; a.target = "_blank"; a.rel = "noopener nofollow";
      if (h.resim) {
        var img = el("img", "h-resim"); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.referrerPolicy = "no-referrer";
        img.width = 92; img.height = 58; img.src = h.resim;
        img.addEventListener("error", function(){ img.replaceWith(ikon()); });
        a.appendChild(img);
      } else a.appendChild(ikon());
      var m = el("span", "h-metin");
      m.appendChild(el("b", null, h.baslik));
      m.appendChild(el("small", null, [h.kaynak, zaman(h.tarih)].filter(Boolean).join(" · ")));
      a.appendChild(m); li.appendChild(a); parca.appendChild(li);
    });
    liste.replaceChildren(parca);
  }
  /* En küçük uygun boyutu seç: küçük resim 92 px, retina ekran için 180 px ve üstü yeterli */
  function kucukResim(m){
    var b = (m.media_details && m.media_details.sizes) || {}, aday = null;
    Object.keys(b).forEach(function(k){ var s = b[k]; if (s.width >= 180 && (!aday || s.width < aday.width)) aday = s; });
    return guvenli((aday || b.thumbnail || b.medium || {}).source_url || "");
  }
  var KAYNAKLAR = [["buyuksivas.com","Büyük Sivas"],["sivasaktuel.com","Sivas Aktüel"],["sivashaber.com.tr","Sivas Haber"]];
  function wp(i){
    i = i || 0;
    if (i >= KAYNAKLAR.length) return Promise.reject();
    var alan = KAYNAKLAR[i][0], ad = KAYNAKLAR[i][1];
    var c = new AbortController(); setTimeout(function(){ c.abort(); }, 7000);
    return fetch("https://" + alan + "/wp-json/wp/v2/posts?per_page=" + ADET + "&_embed=wp:featuredmedia&_fields=title,link,date_gmt,_links,_embedded", {signal: c.signal, credentials: "omit", referrerPolicy: "no-referrer"})
      .then(function(r){ if (!r.ok) throw 0; return r.json(); })
      .then(function(d){
        if (!Array.isArray(d) || !d.length) throw 0;
        return d.map(function(p){
          var m = (p._embedded && p._embedded["wp:featuredmedia"] || [])[0] || {};
          return { baslik: metin(p.title && p.title.rendered), link: guvenli(p.link), resim: kucukResim(m), kaynak: ad, tarih: new Date(p.date_gmt + "Z") };
        });
      })
      .then(function(o){ tumu.href = "https://" + alan + "/"; return o; })
      .catch(function(){ return wp(i + 1); });
  }
  function google(){
    return fetch("https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent("https://news.google.com/rss/search?q=Sivas&hl=tr&gl=TR&ceid=TR:tr"), {credentials: "omit", referrerPolicy: "no-referrer"})
      .then(function(r){ return r.json(); })
      .then(function(d){
        if (d.status !== "ok" || !d.items || !d.items.length) throw 0;
        tumu.href = "https://news.google.com/search?q=Sivas&hl=tr&gl=TR&ceid=TR:tr";
        return d.items.map(function(h){
          var t = metin(h.title), p = t.lastIndexOf(" - ");
          return { baslik: p > 0 ? t.slice(0,p) : t, kaynak: p > 0 ? t.slice(p+3) : "", link: guvenli(h.link), resim: "", tarih: new Date(String(h.pubDate).replace(" ","T") + "Z") };
        }).sort(function(a,b){ return b.tarih - a.tarih; });
      });
  }
  wp(0).catch(google).then(ciz).catch(function(){
    liste.replaceChildren(el("li", "yukleniyor", "Haberler şu an yüklenemedi. Aşağıdaki bağlantıdan güncel Sivas haberlerine ulaşabilirsiniz."));
  });
})();

/* Üst bölümdeki canlı "Şu an açık" rozeti: Türkiye saatini gösterir */
(function(){
  var el = document.getElementById("durum-saat");
  if (!el) return;
  var f = new Intl.DateTimeFormat("tr-TR", {hour: "2-digit", minute: "2-digit", timeZone: "Europe/Istanbul"});
  function guncelle(){ el.textContent = "Saat " + f.format(new Date()); el.hidden = false; }
  guncelle(); setInterval(guncelle, 30000);
})();

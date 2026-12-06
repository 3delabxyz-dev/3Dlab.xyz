/* 3Dlab.xyz | rendelésszám
 * Egy ajánlatkéréshez pontosan egy azonosító tartozik (3DL-ÉÉÉÉHHNN-ÓÓPPMM, budapesti idő szerint).
 * Ugyanezt használja az index.html (levél tárgya, feltöltött fájlok neve, köszönő üzenet)
 * és az excel-ajanlat.js (Excel, fájlnév), ha az a window.ORDER_ID értéket olvassa.
 *
 * BIZTONSÁGI KAPCSOLÓ: az azonosító csak akkor kerül az index.html-be, ha az excel-ajanlat.js
 * már az ORDER_ID-t használja. Így nem fordulhat elő, hogy a levélben és az Excelben két
 * különböző szám szerepeljen. Amíg az excel-ajanlat.js nincs átírva, az oldal pontosan úgy
 * működik, mint eddig.
 */
(function () {
  'use strict';
  var current = null;
  var ready = false;

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function stamp() {
    try {
      var parts = new Intl.DateTimeFormat('hu-HU', {
        timeZone: 'Europe/Budapest', year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
      }).formatToParts(new Date());
      var o = {};
      parts.forEach(function (p) { o[p.type] = p.value; });
      if (o.year && o.month && o.day && o.hour && o.minute && o.second) {
        return o.year + o.month + o.day + '-' + o.hour + o.minute + o.second;
      }
    } catch (e) { /* tartalék: helyi idő */ }
    var d = new Date();
    return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
  }

  var R = {
    /* Az aktuális ajánlatkérés azonosítója. Az első hívásnál jön létre, utána ugyanaz marad,
       amíg a beküldés sikerül (reset). Hibás beküldés után az újrapróbálkozás is ugyanazt kapja. */
    get: function () { if (!current) current = '3DL-' + stamp(); return current; },
    reset: function () { current = null; },
    /* Be van-e kötve az excel-ajanlat.js? */
    ready: function () { return ready; },
    /* A feltöltött fájl neve az azonosítóval: 3DL-…__eredeti_nev.ext */
    fileName: function (name) { return ready ? R.get() + '__' + name : name; }
  };

  window.Rendelesszam = R;
  try {
    Object.defineProperty(window, 'ORDER_ID', { get: R.get, set: function () {}, configurable: true });
  } catch (e) { /* ha már létezik, hagyjuk */ }

  /* Megnézi, hogy az excel-ajanlat.js használja-e az ORDER_ID-t.
     Az oldal betöltése után fut, mert az excel-ajanlat.js script-címkéje ez a fájl UTÁN következik. */
  var base = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/[^\/]*$/, '') : '';
  function detect() {
    try {
      var s = document.querySelector('script[src*="excel-ajanlat"]');
      var url = s ? s.src : base + 'excel-ajanlat.js';
      if (!window.fetch) return;
      fetch(url, { cache: 'no-cache' })
        .then(function (r) { return r.ok ? r.text() : ''; })
        .then(function (t) { ready = /ORDER_ID|Rendelesszam/.test(t); })
        .catch(function () { ready = false; });
    } catch (e) { ready = false; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', detect);
  else detect();
})();

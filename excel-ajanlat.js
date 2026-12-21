/* 3Dlab.xyz – professzionális Excel árajánlat-lap + Cloudflare Worker (Resend) küldés.
   Beillesztés: <script src="excel-ajanlat.js"></script> az index.html végén, a fő <script> UTÁN. */
(function(){
  const MAIL_URL = 'https://3dlab-mail.3delab-xyz.workers.dev/';

  const loadX = () => window.ExcelJS
    ? Promise.resolve()
    : new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = 'https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js';
        s.onload = ok;
        s.onerror = () => no(new Error('ExcelJS nem töltődött be'));
        document.head.appendChild(s);
      });

  const qf = $('quoteForm');
  if (qf) qf.addEventListener('focusin', () => loadX().catch(() => {}), { once: true });

  function bufToBase64(buffer) {
    const bytes = new Uint8Array(buffer);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  async function build(isPrint, L, U, fd) {
    await loadX();
    const now = new Date(), z = n => String(n).padStart(2, '0');
    /* Közös rendelésszám: a rendelesszam.js adja (window.ORDER_ID), így a levél tárgyában, a feltöltött
       fájlok nevében, a köszönő üzenetben és az Excelben ugyanaz az azonosító szerepel.
       Ha a rendelesszam.js nem töltődött be, itt készül egy azonosító ugyanabban a formában. */
    const ref = window.ORDER_ID || ('3DL-' + now.getFullYear() + z(now.getMonth() + 1) + z(now.getDate()) + '-' + z(now.getHours()) + z(now.getMinutes()) + z(now.getSeconds()));
    const INK = 'FF0B0B0C', BLU = 'FF1C3BFF', LG = 'FFEDEDEA', AR = 'Arial';
    const fill = c => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: c } });
    const th = { style: 'thin', color: { argb: 'FFB5B5B0' } };
    const box = { top: th, bottom: th, left: th, right: th };

    const wb = new ExcelJS.Workbook();
    wb.creator = '3Dlab.xyz';
    wb.created = now;

    const ws = wb.addWorksheet('Árajánlat-kérés', {
      views: [{ showGridLines: false }],
      pageSetup: { paperSize: 9, orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0 }
    });
    [36, 11, 24, 14, 8, 14, 14, 16, 16, 18].forEach((w, i) => ws.getColumn(i + 1).width = w);

    const nxt = () => ws.lastRow.number + 1;
    const gap = () => { ws.addRow([]).height = 8; };
    const band = (v, bg, sz, h, col) => {
      const r = ws.addRow([v]), c = r.getCell(1);
      c.fill = fill(bg);
      c.font = { name: AR, size: sz, bold: true, color: { argb: col || 'FFFFFFFF' } };
      c.alignment = { vertical: 'middle', indent: 1 };
      r.height = h;
      ws.mergeCells(r.number, 1, r.number, 10);
    };
    const sec = t => { gap(); band(t.toUpperCase(), INK, 10, 22); };
    const kv = (k, v, h, last) => {
      const r = ws.addRow([k, v]), a = r.getCell(1), b = r.getCell(2);
      a.font = { name: AR, size: 10, bold: true };
      a.fill = fill(LG);
      a.alignment = { vertical: 'top', indent: 1 };
      b.font = { name: AR, size: 10 };
      b.alignment = { vertical: 'top', horizontal: 'left', wrapText: true, indent: 1 };
      a.border = box;
      b.border = box;
      if (h) r.height = h;
      ws.mergeCells(r.number, 2, r.number, last || 10);
      return b;
    };
    const hh = t => Math.max(20, Math.ceil((t || '').length / 115) * 15 + 6);

    band({
      richText: [
        { text: '3Dlab', font: { name: AR, size: 22, bold: true, color: { argb: 'FFFFFFFF' } } },
        { text: '.xyz', font: { name: AR, size: 22, bold: true, color: { argb: 'FF7D93FF' } } }
      ]
    }, INK, 22, 40);
    band('ÁRAJÁNLAT-KÉRÉS   ·   ' + ref + '   ·   ' + now.toLocaleString('hu-HU'), BLU, 11, 24);

    sec('Ügyfél');
    kv('Név', fd.get('ugyfel_neve') || '—');
    const em = fd.get('ugyfel_email') || '';
    const emCell = kv('E-mail', em ? { text: em, hyperlink: 'mailto:' + em } : '—');
    if (em) emCell.font = { name: AR, size: 10, color: { argb: BLU }, underline: true };
    kv('Telefon', fd.get('ugyfel_telefon') || '—');
    kv('Szolgáltatás', fd.get('valasztott_szolgaltatas') || '—');

    const pp = +($('mat') && $('mat').value) || 0;
    const trayFee = (typeof TRAYFEE !== 'undefined') ? TRAYFEE : 1000;
    const rate = (typeof RATE !== 'undefined') ? RATE : 200;
    // legkisebb rendelés; ha van kézi árazású tétel, a teljes összeget úgyis kézzel állapítjuk meg
    const minOrder = (typeof MINORDER !== 'undefined' && L.every(it => it.r)) ? MINORDER : 0;
    const bTText = ($('bT') && $('bT').textContent) || '0';
    const tr = Math.round((parseInt(bTText.replace(/\D/g, ''), 10) || 0) / (trayFee || 1));
    const A = {};

    if (isPrint) {
      const dm = id => ($(id) && $(id).value ? $(id).value.replace('.', ',') : '—');
      const SN = { fine: 'Extra finom', mid: 'Normál', rough: 'Gyors / durva' };
      const TN = { deco: 'Dísz', std: 'Normál', strong: 'Erős', max: 'Extra erős' };
      sec('Nyomtatási beállítások');
      const matSel = $('mat');
      kv('Anyag', (matSel && matSel.selectedOptions[0]) ? matSel.selectedOptions[0].textContent.split(':')[0] : '—');
      kv('Fúvóka / réteg', dm('noz') + ' mm / ' + dm('lay') + ' mm');
      kv('Fal / kitöltés', dm('wall') + ' mm / ' + (($('inf') && $('inf').value) || '—') + '%');
      const surfVal = (typeof surf !== 'undefined') ? SN[surf] : undefined;
      const strVal = (typeof stre !== 'undefined') ? TN[stre] : undefined;
      const gSurfDim = $('gSurf') && $('gSurf').classList.contains('dim');
      const gStrDim = $('gStr') && $('gStr').classList.contains('dim');
      kv('Felület / erősség', (gSurfDim || !surfVal ? 'egyedi' : surfVal) + ' / ' + (gStrDim || !strVal ? 'egyedi' : strVal));
      const nt = (($('notes') && $('notes').value) || '').trim() || '—';
      kv('Megjegyzés', nt, hh(nt));

      sec('Árazási paraméterek (a sárga mezők átírhatók)');
      const par = (k, v, f) => {
        const n = nxt(), c = kv(k, v, 0, 3);
        c.numFmt = f;
        c.fill = fill('FFFFF6CC');
        c.font = { name: AR, size: 10, bold: true, color: { argb: BLU } };
        c.alignment = { horizontal: 'right' };
        return '$B$' + n;
      };
      A.rate = par('Gépidő díja', rate, '#,##0 "Ft/óra"');
      A.fil = par('Filament ára', pp, '#,##0 "Ft/100 g"');
      A.fee = par('Előkészítés', trayFee, '#,##0 "Ft/tálca"');
      A.tr = par('Tálcák száma', tr, '0');
      A.dis = par('Kedvezmény', 0, '0%');
      A.min = par('Legkisebb végösszeg', minOrder, '#,##0 "Ft"');
    } else {
      sec('Tervezési igény');
      const d = (($('det') && $('det').value) || '').trim() || '—';
      kv('Leírás', d, hh(d));
      kv('Darabszám a tervezés után', ($('dq') && $('dq').value) || '1');
    }

    sec('Fájlok' + (L.length ? ' – a fájlnévre kattintva letölthető' : ''));
    const H = isPrint
      ? ['Fájl', 'Formátum', 'Befoglaló méret (mm)', 'Térfogat (cm³)', 'Db', 'Súly össz. (g)', 'Idő össz. (ó:pp)', 'Filament (Ft)', 'Gépidő (Ft)', 'Összesen (Ft)']
      : ['Fájl', 'Formátum', 'Méret (MB)'];
    const hr = ws.addRow(H);
    hr.height = 34;
    H.forEach((_, k) => {
      const c = hr.getCell(k + 1);
      c.fill = fill(BLU);
      c.font = { name: AR, size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
      c.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
      c.border = box;
    });

    let sF = 0, sM = 0, ok = 0;
    const r0 = nxt();
    L.forEach((it, i) => {
      const n = nxt(), url = U[it.name];
      const nm = url ? { text: it.name, hyperlink: url } : it.name;
      const R = isPrint ? it.r : null, g = it.geo;
      let v;
      if (isPrint) {
        if (R) { ok++; sF += R.w / 100 * pp; sM += R.h * rate; }
        const stLabel = (typeof ST !== 'undefined' && ST[it.state]) ? ST[it.state] : 'Kézi árazás';
        v = [
          nm,
          (it.ext || '').toUpperCase(),
          g && g.dim ? g.dim.map(x => x.toFixed(1)).join(' × ') : '—',
          g && typeof g.vol === 'number' ? +g.vol.toFixed(2) : '—',
          it.qty,
          R ? +R.w.toFixed(1) : null,
          R ? R.h / 24 : null,
          R ? { formula: 'F' + n + '/100*' + A.fil, result: R.w / 100 * pp } : null,
          R ? { formula: 'G' + n + '*24*' + A.rate, result: R.h * rate } : null,
          R ? { formula: 'H' + n + '+I' + n, result: R.w / 100 * pp + R.h * rate } : stLabel
        ];
      } else {
        v = [nm, (it.ext || '').toUpperCase(), +(it.f.size / 1048576).toFixed(2)];
      }
      const r = ws.addRow(v);
      r.height = 20;
      v.forEach((_, k) => {
        const c = r.getCell(k + 1);
        c.border = box;
        c.font = k === 0 && url ? { name: AR, size: 10, color: { argb: BLU }, underline: true } : { name: AR, size: 10 };
        c.alignment = {
          vertical: 'middle',
          horizontal: k === 0 ? 'left' : (k < 3 || k === 4) ? 'center' : 'right',
          indent: k === 0 ? 1 : 0,
          wrapText: k === 0
        };
        if (i % 2) c.fill = fill('FFF6F6F3');
      });
      if (isPrint) {
        r.getCell(4).numFmt = '0.0';
        r.getCell(6).numFmt = '0.0';
        r.getCell(7).numFmt = '[h]:mm';
        [8, 9, 10].forEach(k => r.getCell(k).numFmt = '#,##0 "Ft"');
      }
    });

    gap();
    if (!isPrint) {
      kv('Árazás', 'Egyedi ajánlat a skicc és a leírás alapján.');
    } else if (!ok) {
      kv('Összeg', L.length ? 'Egyedi ajánlat: a fájl(ok) kézi árazást igényelnek.' : 'Nincs feltöltött fájl.');
    } else {
      const r1 = r0 + L.length - 1;
      const tot = (k, f, res, big) => {
        const n = nxt(), r = ws.addRow([k]), a = r.getCell(1), j = r.getCell(10);
        j.value = { formula: f, result: res };
        j.numFmt = '#,##0 "Ft"';
        j.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
        a.alignment = { horizontal: 'right', vertical: 'middle', indent: 1 };
        [a, j].forEach(c => {
          c.font = { name: AR, size: big ? 13 : 10, bold: !!big, color: { argb: big ? 'FFFFFFFF' : INK } };
          c.fill = fill(big ? BLU : LG);
          c.border = box;
        });
        r.height = big ? 30 : 20;
        ws.mergeCells(n, 1, n, 9);
        return n;
      };
      const nF = tot('Filament összesen', 'SUM(H' + r0 + ':H' + r1 + ')', sF);
      const nM = tot('Gépidő összesen', 'SUM(I' + r0 + ':I' + r1 + ')', sM);
      const nT = tot('Előkészítés', A.tr + '*' + A.fee, tr * trayFee);
      const nS = tot('Részösszeg', 'J' + nF + '+J' + nM + '+J' + nT, sF + sM + tr * trayFee);
      const nD = tot('Kedvezmény', '-J' + nS + '*' + A.dis, 0);
      const net = sF + sM + tr * trayFee, up = Math.max(0, minOrder - net);
      const nU = tot('Kiegészítés a legkisebb rendelésig', 'MAX(0,' + A.min + '-J' + nS + '-J' + nD + ')', up);
      tot('AJÁNLOTT VÉGÖSSZEG', 'J' + nS + '+J' + nD + '+J' + nU, net + up, 1);
      if (ok < L.length) {
        gap();
        kv('Figyelem', (L.length - ok) + ' tétel kézi árazást igényel, az összeg ezeket nem tartalmazza.');
      }
    }

    gap();
    band('Becsült ajánlat · a végleges összeget átnézés után e-mailben erősítjük meg · 3delab.xyz@gmail.com · +36 30 420 3097', LG, 9, 22, 'FF3A3A37');

    const buf = await wb.xlsx.writeBuffer();
    const filename = 'Arajanlat-' + ref + '.xlsx';
    return {
      ref,
      filename,
      base64: bufToBase64(buf),
      file: new File([buf], filename, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
    };
  }

  function fdToRows(fd, ref) {
    const skip = new Set(['subject', 'access_key', 'from_name', 'replyto', 'botcheck']);
    const rows = [['Ajánlat azonosító', ref]];
    for (const [k, v] of fd.entries()) {
      if (skip.has(k)) continue;
      if (v instanceof File) continue;
      const val = String(v ?? '').trim();
      if (!val) continue;
      rows.push([k, val]);
    }
    return rows.slice(0, 40);
  }

  const _post = window.post;
  window.post = async function(fd) {
    const btn = $('btnSend');
    const origText = btn ? btn.textContent : '';
    let x = null;

    if (!fd.has('ajanlat_azonosito')) {
      try {
        if (btn) btn.textContent = 'Excel összeállítása...';
        const sPrintEl = $('sPrint');
        const isPrint = sPrintEl ? !sPrintEl.hidden : true;
        const L = isPrint ? (S.print || []) : (S.design || []);
        const U = {};
        String(fd.get('fajl_letoltese') || '').split('\n').forEach(l => {
          const m = l.match(/^(.*): (https?:\/\/\S+)$/);
          if (m) U[m[1]] = m[2];
        });
        x = await build(isPrint, L, U, fd);
        fd.set('ajanlat_azonosito', x.ref);
        const rawSubj = String(fd.get('subject') || 'Új ajánlatkérés');
        const subj = rawSubj.includes(x.ref)
          ? rawSubj   /* az index.html már beírta: [3DL-…] Új ajánlatkérés: … */
          : rawSubj.includes('Új ajánlatkérés')
          ? rawSubj.replace('Új ajánlatkérés', 'Új ajánlatkérés ' + x.ref)
          : (rawSubj + ' – ' + x.ref);
        fd.set('subject', subj);
      } catch (err) {
        console.warn('Excel összeállítása sikertelen:', err);
      }
    }

    if (MAIL_URL && x && x.base64 && x.base64.length <= 4000000) {
      try {
        if (btn) btn.textContent = 'Küldés folyamatban...';
        const replyto = String(fd.get('ugyfel_email') || '').trim();
        const subject = String(fd.get('subject') || ('Új ajánlatkérés ' + x.ref));
        const rows = fdToRows(fd, x.ref);
        const res = await fetch(MAIL_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ subject, replyto, rows, filename: x.filename, xlsx: x.base64 })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          throw new Error(data.error || ('Worker HTTP ' + res.status));
        }
        return data;
      } catch (err) {
        console.warn('Worker küldés sikertelen, tartalék küldés (_post):', err);
      } finally {
        if (btn && origText) btn.textContent = origText;
      }
    }

    if (btn && origText) btn.textContent = origText;
    if (typeof _post === 'function') return _post(fd);
    throw new Error('Nincs elérhető küldési mód');
  };
})();

/*
 * vekony-falak.js
 * "Nagyon vékony rész" figyelmeztetés a 3D előnézeten (a rocket3d kalkulátorhoz hasonlóan).
 *
 * Bekötés: az index.html-ben, az excel-ajanlat.js sor mellé / alá:
 *     <script src="vekony-falak.js"></script>
 *
 * Működés: minden háromszög középpontjából sugarat lő befelé (a normál ellenkező irányába),
 * és megméri, milyen messze van a túloldali fal. Ahol ez kisebb, mint a kiválasztott fúvóka
 * átmérője, ott a fal "nagyon vékony". Ezek pirosan jelennek meg a modellen.
 * A mérés egyszer fut le fájlonként, a fúvóka váltásakor csak az értékelés frissül.
 */
(function () {
'use strict';
if (typeof showPreview !== 'function' || typeof renderInfo !== 'function' || typeof S === 'undefined' || typeof $ !== 'function') return;

const MAX_RAY = 120000;   // ennyi háromszögből indítunk sugarat (felette ritkítunk)
const MAX_TRI = 600000;   // ennél részletesebb hálót nem vizsgálunk (a böngésző lefagyna)
const EPS = .005;         // mm, a sugár ennyivel a felszín alatt indul
const CELL = 2;           // mm, az ennél közelebbi vékony részek akkor is egy "hely", ha a hálóban nem érnek össze
const MARGIN = .01;       // mm, a pontosan fúvóka-vastag fal még nem számít vékonynak
/* A küszöb: fúvókaátmérő. Szigorúbb figyelmeztetéshez pl.: +$('noz').value*1.2-MARGIN */
const threshold = () => +$('noz').value - MARGIN;

//<core>
/* BVH gyorsítószerkezet + legközelebbi találat keresése (Möller–Trumbore) */
function bvh(V, n) {
  const cen = new Float32Array(n * 3), idx = new Uint32Array(n), cap = 2 * n + 2,
        box = new Float32Array(cap * 6), A = new Int32Array(cap), C = new Int32Array(cap),
        stk = new Int32Array(128), R = { t: 0, i: -1, det: 0 };
  for (let i = 0; i < n; i++) {
    const k = i * 9; idx[i] = i;
    cen[i * 3] = (V[k] + V[k + 3] + V[k + 6]) / 3;
    cen[i * 3 + 1] = (V[k + 1] + V[k + 4] + V[k + 7]) / 3;
    cen[i * 3 + 2] = (V[k + 2] + V[k + 5] + V[k + 8]) / 3;
  }
  let nn = 1; const st = [0, 0, n];
  while (st.length) {
    const e = st.pop(), s = st.pop(), nd = st.pop();
    let x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30,
        u0 = 1e30, v0 = 1e30, w0 = 1e30, u1 = -1e30, v1 = -1e30, w1 = -1e30;
    for (let q = s; q < e; q++) {
      const t = idx[q], k = t * 9;
      for (let j = 0; j < 9; j += 3) {
        const x = V[k + j], y = V[k + j + 1], z = V[k + j + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      const u = cen[t * 3], v = cen[t * 3 + 1], w = cen[t * 3 + 2];
      if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; if (w < w0) w0 = w; if (w > w1) w1 = w;
    }
    const b = nd * 6; box[b] = x0; box[b + 1] = y0; box[b + 2] = z0; box[b + 3] = x1; box[b + 4] = y1; box[b + 5] = z1;
    if (e - s <= 4) { A[nd] = s; C[nd] = e - s; continue; }
    const du = u1 - u0, dv = v1 - v0, dw = w1 - w0, ax = du >= dv && du >= dw ? 0 : dv >= dw ? 1 : 2,
          mid = ax === 0 ? (u0 + u1) / 2 : ax === 1 ? (v0 + v1) / 2 : (w0 + w1) / 2;
    let i = s, j = e - 1;
    while (i <= j) { if (cen[idx[i] * 3 + ax] < mid) i++; else { const t = idx[i]; idx[i] = idx[j]; idx[j] = t; j--; } }
    let m = i; if (m <= s || m >= e) m = (s + e) >> 1;
    const l = nn; nn += 2; A[nd] = l; C[nd] = 0; st.push(l, s, m, l + 1, m, e);
  }
  return function (ox, oy, oz, dx, dy, dz) {
    const ix = Math.abs(dx) < 1e-12 ? 1e12 : 1 / dx, iy = Math.abs(dy) < 1e-12 ? 1e12 : 1 / dy, iz = Math.abs(dz) < 1e-12 ? 1e12 : 1 / dz;
    let best = 1e30, sp = 0; R.i = -1; stk[sp++] = 0;
    while (sp) {
      const nd = stk[--sp], b = nd * 6;
      let s0 = (box[b] - ox) * ix, s1 = (box[b + 3] - ox) * ix, tn, tf;
      if (s0 > s1) { tn = s1; tf = s0; } else { tn = s0; tf = s1; }
      s0 = (box[b + 1] - oy) * iy; s1 = (box[b + 4] - oy) * iy; if (s0 > s1) { const w = s0; s0 = s1; s1 = w; } if (s0 > tn) tn = s0; if (s1 < tf) tf = s1;
      s0 = (box[b + 2] - oz) * iz; s1 = (box[b + 5] - oz) * iz; if (s0 > s1) { const w = s0; s0 = s1; s1 = w; } if (s0 > tn) tn = s0; if (s1 < tf) tf = s1;
      if (tf < 0 || tn > tf || tn > best) continue;
      if (C[nd]) {
        for (let q = A[nd], qe = q + C[nd]; q < qe; q++) {
          const ti = idx[q], k = ti * 9, ax = V[k], ay = V[k + 1], az = V[k + 2],
                e1x = V[k + 3] - ax, e1y = V[k + 4] - ay, e1z = V[k + 5] - az,
                e2x = V[k + 6] - ax, e2y = V[k + 7] - ay, e2z = V[k + 8] - az,
                px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x,
                det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-12 && det < 1e-12) continue;
          const id = 1 / det, tx = ox - ax, ty = oy - ay, tz = oz - az, u = (tx * px + ty * py + tz * pz) * id;
          if (u < 0 || u > 1) continue;
          const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * id;
          if (v < 0 || u + v > 1) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * id;
          if (t > 1e-7 && t < best) { best = t; R.i = ti; R.det = det; }
        }
      } else { stk[sp++] = A[nd]; stk[sp++] = A[nd] + 1; }
    }
    R.t = best; return R;
  };
}
/* Falvastagság egy háromszögnél: sugár befelé; a találatnak "kilépő" oldalnak kell lennie (det<0). */
function cast(V, i, hit) {
  cast.sz = -1;   // a szemközti háromszög sorszáma: ez a fal másik oldala
  const k = i * 9, ax = V[k], ay = V[k + 1], az = V[k + 2],
        e1x = V[k + 3] - ax, e1y = V[k + 4] - ay, e1z = V[k + 5] - az,
        e2x = V[k + 6] - ax, e2y = V[k + 7] - ay, e2z = V[k + 8] - az;
  let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x;
  const l = Math.hypot(nx, ny, nz); if (l < 1e-4) return Infinity;   // elfajult / apró háromszög
  nx /= l; ny /= l; nz /= l;
  const r = hit(ax + (e1x + e2x) / 3 - nx * EPS, ay + (e1y + e2y) / 3 - ny * EPS, az + (e1z + e2z) / 3 - nz * EPS, -nx, -ny, -nz);
  if (r.i < 0 || r.det > 0) return Infinity;
  cast.sz = r.i; return r.t + EPS;
}
//</core>

/* ---- mérés (a háttérben, darabokban, hogy az oldal ne fagyjon le) ---- */
const nap = () => new Promise(r => setTimeout(r, 0));
async function run(it) {
  const T = it.tris, n = T.length; it.thinOn = true;
  if (n > MAX_TRI) { it.thin = { skip: true }; return; }
  const th = new Float32Array(n).fill(Infinity), sz = new Int32Array(n).fill(-1), t = it.thin = { th, sz, done: false, pct: 0 };
  await nap(); if (!S.print.includes(it)) return;
  const V = new Float32Array(n * 9); for (let i = 0; i < n; i++) V.set(T[i], i * 9);
  const hit = bvh(V, n), step = Math.max(1, Math.ceil(n / MAX_RAY));
  for (let i = 0; i < n;) {
    const t0 = performance.now();
    while (i < n && performance.now() - t0 < 14)
      for (let c = 0; c < 200 && i < n; c++, i++) if (i % step === 0) { th[i] = cast(V, i, hit); sz[i] = cast.sz; }
    t.pct = Math.floor(i / n * 100);
    if (!S.print.includes(it)) return;
    if (S.print[S.selP] === it) ui();
    await nap();
  }
  t.done = true; ui();
}

/* ---- értékelés a fúvóka alapján: jelölt háromszögek, "helyek" száma, legvékonyabb pont ----
   Ami összefügg, az egy hely: közös csúcsuk van, egymás túloldalai (ugyanannak a falnak a két fele), vagy CELL távolságon belül vannak. */
function calc(it) {
  const thr = threshold(), c = it.thinC;
  if (c && c.thr === thr) return c;
  const { th, sz } = it.thin, T = it.tris, flags = new Uint8Array(th.length), L = []; let min = Infinity;
  for (let i = 0; i < th.length; i++) if (th[i] < thr) { flags[i] = 1; L.push(i); if (th[i] < min) min = th[i]; }
  const ap = new Int32Array(th.length); let count = L.length;
  const gyok = i => { while (ap[i] !== i) i = ap[i] = ap[ap[i]]; return i; };
  const egy = (a, b) => { a = gyok(a); b = gyok(b); if (a !== b) { ap[a] = b; count--; } };
  for (const i of L) ap[i] = i;
  const csucs = new Map(), cells = new Map(), cel = (x, y, z) => x + ',' + y + ',' + z;
  for (const i of L) {
    const t = T[i], m = [0, 0, 0];
    for (let k = 0; k < 9; k += 3) {
      const p = cel(Math.round(t[k] * 500), Math.round(t[k + 1] * 500), Math.round(t[k + 2] * 500)), j = csucs.get(p);
      if (j === undefined) csucs.set(p, i); else egy(i, j);
      m[0] += t[k]; m[1] += t[k + 1]; m[2] += t[k + 2];
    }
    if (sz[i] >= 0 && flags[sz[i]]) egy(i, sz[i]);
    const q = m.map(v => Math.floor(v / 3 / CELL)), p = cel(q[0], q[1], q[2]), e = cells.get(p);
    if (e) egy(i, e.i); else cells.set(p, { i, q });
  }
  for (const { i, q } of cells.values())
    for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let d = -1; d < 2; d++) {
      const e = cells.get(cel(q[0] + a, q[1] + b, q[2] + d)); if (e) egy(i, e.i);
    }
  return it.thinC = { thr, flags, min, count };
}
/* ---- pirosra festés a 3D modellen ---- */
const GREY = [.612, .612, .596], RED = [.95, .12, .2];
function paint() {
  const m = currentMesh, it = S.print[S.selP];
  if (!m || !it || m.userData.thin !== it.tris) return;
  const f = it.thin && it.thin.done && it.thinOn ? calc(it) : null, sig = f ? f.thr : '-';
  if (m.userData.sig === sig) return; m.userData.sig = sig;
  const att = m.geometry.getAttribute('color'), a = att.array;
  for (let i = 0, n = a.length / 9; i < n; i++) {
    const c = f && f.flags[i] ? RED : GREY;
    for (let k = 0; k < 9; k += 3) { a[i * 9 + k] = c[0]; a[i * 9 + k + 1] = c[1]; a[i * 9 + k + 2] = c[2]; }
  }
  att.needsUpdate = true;
}

/* ---- felület: figyelmeztető doboz ---- */
const fm = x => x.toFixed(2).replace('.', ',');
function mail() {   // az ajánlatkérő e-mailbe is bekerül
  const s = S.print.filter(i => i.thin && i.thin.done).map(i => {
    const r = calc(i); return i.name + ': ' + (r.count ? r.count + ' helyen vékony, legvékonyabb ' + fm(r.min) + ' mm' : 'nincs vékony rész');
  });
  $('hThin').value = s.length ? s.join(' | ') : '-';
}
function ui() {
  mail();
  const box = $('thinBox'), chip = $('thinChip'), sw = $('thinSw'), msg = $('thinM'),
        it = S.print[S.selP], t = it && it.thin;
  if (!t || t.skip || it.state !== 'ok') { box.hidden = chip.hidden = true; return; }
  box.hidden = false;
  if (!t.done) { $('thinS').textContent = 'ellenőrzés folyamatban… ' + t.pct + '%'; sw.hidden = msg.hidden = chip.hidden = true; return; }
  const r = calc(it);
  if (!r.count) { $('thinS').textContent = 'nem találtunk nagyon vékony részt · becslés'; sw.hidden = msg.hidden = chip.hidden = true; paint(); return; }
  $('thinS').textContent = r.count + ' hely · becslés, a modellen mutatjuk';
  sw.hidden = false; sw.setAttribute('aria-checked', String(!!it.thinOn));
  msg.hidden = !!it.thinX; chip.hidden = !it.thinOn;
  $('thinTx').textContent = r.count + ' helyen nagyon vékony, a legvékonyabb pont ' + fm(r.min) + ' mm (a kiválasztott fúvóka ' + String(+$('noz').value).replace('.', ',') + ' mm). Ilyen vékony rész eltörhet vagy hiányos lehet.';
  paint();
}

/* ---- beépítés az oldalba (nem duplázódik, ha a szerkesztő mentette az elemeket) ---- */
function mount() {
  if (!$('thin-style')) {
    const st = document.createElement('style'); st.id = 'thin-style';
    st.textContent =
      '.thin{border:2px solid var(--ink);background:#b9b9b6;margin-bottom:1.2rem}' +
      '.thin-h{display:flex;justify-content:space-between;align-items:center;gap:.6rem 1rem;flex-wrap:wrap;padding:.7rem .9rem}' +
      '.thin-h strong{display:block;font-size:.8rem;text-transform:uppercase;letter-spacing:.07em}' +
      '#thinS{display:block;font-size:.85rem;color:var(--mid)}' +
      '.sw{display:flex;align-items:center;gap:.7rem;background:none;border:0;padding:0;font:700 .8rem var(--f);text-transform:uppercase;letter-spacing:.05em;color:var(--ink);cursor:pointer}' +
      '.sw i{position:relative;flex:none;width:2.8rem;height:1.5rem;background:var(--mid);border:2px solid var(--ink);transition:background .15s}' +
      '.sw i::after{content:"";position:absolute;top:2px;left:2px;width:1rem;height:1rem;background:var(--off);transition:left .15s}' +
      '.sw[aria-checked=true] i{background:var(--blue)}' +
      '.sw[aria-checked=true] i::after{left:calc(100% - 1rem - 2px)}' +
      '.thin-m{display:flex;justify-content:space-between;align-items:center;gap:1rem;flex-wrap:wrap;padding:.8rem .9rem;border-top:2px solid var(--ink)}' +
      '.thin-tx{flex:1;min-width:200px;font-size:.9rem;font-weight:700;color:#8a1020}' +
      '.thin-x{padding:.7rem 1.1rem;background:var(--ink);color:var(--off);border:0;font:700 .85rem var(--f);text-transform:uppercase;letter-spacing:.05em;cursor:pointer}' +
      '.thin-x:hover{background:var(--blue)}' +
      '.thin-chip{position:absolute;right:.5rem;bottom:.5rem;z-index:2;pointer-events:none;display:flex;align-items:center;gap:.4rem;background:var(--ink);color:var(--off);padding:.2rem .5rem;border:1px solid #f2263a;font:700 .7rem var(--f);letter-spacing:.06em;text-transform:uppercase}' +
      '.thin-chip i{width:.6rem;height:.6rem;background:#f2263a}' +
      '.thin [hidden],.thin[hidden],.thin-chip[hidden]{display:none!important}';
    document.head.appendChild(st);
  }
  if (!$('thinBox'))
    $('an').insertAdjacentHTML('beforebegin',
      '<div class="thin" id="thinBox" hidden>' +
      '<div class="thin-h"><div><strong>Vékony falak</strong><span id="thinS"></span></div>' +
      '<button type="button" class="sw" id="thinSw" role="switch" aria-checked="true"><span>Mutasd a modellen</span><i></i></button></div>' +
      '<div class="thin-m" id="thinM" hidden><div class="thin-tx" id="thinTx"></div><button type="button" class="thin-x" id="thinX">Elrejtem</button></div></div>');
  if (!$('thinChip'))
    $('stlPreviewWrap').insertAdjacentHTML('beforeend', '<div class="thin-chip" id="thinChip" hidden><i></i>jelölve: nagyon vékony rész</div>');
  if (!$('hThin')) {
    const h = document.createElement('input'); h.type = 'hidden'; h.id = 'hThin'; h.name = 'vekony_reszek'; h.value = '-';
    $('quoteForm').appendChild(h);
  }
  $('thinSw').onclick = () => { const it = S.print[S.selP]; if (it) { it.thinOn = !it.thinOn; ui(); } };
  $('thinX').onclick = () => { const it = S.print[S.selP]; if (it) { it.thinX = true; ui(); } };
}

/* ---- csatlakozás a meglévő függvényekhez ---- */
const _show = window.showPreview;
window.showPreview = function (tris) {
  _show.apply(this, arguments);
  try {
    const m = currentMesh;
    if (m && !m.userData.thin && m.geometry.getAttribute('position').count === tris.length * 3) {
      const col = new Float32Array(tris.length * 9);
      for (let i = 0; i < col.length; i += 3) { col[i] = GREY[0]; col[i + 1] = GREY[1]; col[i + 2] = GREY[2]; }
      m.geometry.setAttribute('color', new THREE.BufferAttribute(col, 3));
      m.material.color.setHex(0xffffff); m.material.vertexColors = true; m.material.needsUpdate = true;
      m.userData.thin = tris;
    }
    paint();
  } catch (e) { console.warn('vekony-falak:', e); }
};
const _info = window.renderInfo;
window.renderInfo = function () {
  _info.apply(this, arguments);
  try {
    S.print.forEach(it => { if (it.tris && it.state === 'ok' && !it.thin) run(it); });
    ui();
  } catch (e) { console.warn('vekony-falak:', e); }
};
mount();
})();

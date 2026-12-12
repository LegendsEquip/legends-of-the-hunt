/* LEGENDS OF THE HUNT — the hunt itself */
(function () {
  'use strict';
  const Hunt = (window.Hunt = { active: false });
  const BW = D.BW, BH = D.BH;
  const $ = id => document.getElementById(id);
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);

  let cv, cx, W = 0, Hh = 0, pr = 1, k = 1, camX = 0, camY = 0, viewW = 0, maxCamX = 0;
  let zone = null, bgImg = null, fg = null, vig = null, st = null, raf = 0, lastT = 0;
  const imgs = {}, masks = {};
  const keys = {};
  let lensZ = 1, camDraw = false, patCx = null;   // zoom of the lens being drawn; true while a camera or a print draws; a context for prints made outside a hunt

  function img(src) {
    let i = imgs[src];
    if (!i) { i = imgs[src] = new Image(); i.src = src; }
    return i;
  }
  const ok = i => i && i.complete && i.naturalWidth > 0;

  function mask(id) {
    let m = masks[id];
    if (!m) {
      const bin = atob(SPR[id].m); m = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) m[i] = bin.charCodeAt(i);
      masks[id] = m;
    }
    return m;
  }
  function maskAt(id, u, v) {
    const s = SPR[id];
    const x = Math.floor(u * s.mw), y = Math.floor(v * s.mh);
    if (x < 0 || y < 0 || x >= s.mw || y >= s.mh) return false;
    const i = y * s.mw + x;
    return (mask(id)[i >> 3] >> (7 - (i & 7))) & 1;
  }

  /* ------------------------------------------------------------ walk-cycle sheets */
  const AN = id => (window.ANIM && window.ANIM[id]) || null;
  const amasks = {};
  function amaskAt(id, f, u, v) {
    const a = window.ANIM[id], x = Math.floor(u * a.mw), y = Math.floor(v * a.mh);
    if (x < 0 || y < 0 || x >= a.mw || y >= a.mh) return false;
    const key = id + ':' + f; let m = amasks[key];
    if (!m) { const bin = atob(a.m[f]); m = amasks[key] = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) m[i] = bin.charCodeAt(i); }
    const i = y * a.mw + x;
    return (m[i >> 3] >> (7 - (i & 7))) & 1;
  }
  function frameOf(c) {                 // which cell of the sheet is showing
    const a = c.an; if (!a) return 0;
    if (c.still) return a.stand;
    if (a.pp) { const m = 2 * (a.n - 1), i = Math.floor(c.ph * m) % m; return i < a.n ? i : m - i; }
    return Math.floor(c.ph * a.n) % a.n;
  }
  function advance(c, dt, rate) {
    const a = c.an; if (!a) return;
    if (!c.still) { c.ph += dt * rate / a.dur; c.ph -= Math.floor(c.ph); }
    c.fi = frameOf(c);
  }
  const HOP = { rabbit: 1, snowhare: 1, jackalope: 1, wolpertinger: 1 };
  function natSpeed(c, g) {             // ground covered per second when the cycle plays at its own pace
    let stride;
    if (HOP[c.id]) stride = g.w * 1.2;
    else if (g.w > g.h * 1.15) stride = g.w * 0.6;
    else if (g.w < g.h * 0.85) stride = g.h * 0.75;
    else stride = (g.w * 0.6 + g.h * 0.75) / 2;
    return stride / c.an.dur;
  }
  /* per land: shadow lean, shadow depth (negative falls toward the hunter), shadow strength, haze colour, haze strength, sky-light colour */
  const LIGHT = {
    pines: [0.55, -0.32, 0.36, '#c4d2cb', 0.42, '#fff0c8'], fae: [-0.5, -0.3, 0.34, '#cfe0a0', 0.26, '#fff3b0'], bayou: [-0.25, -0.18, 0.24, '#566c78', 0.4, '#9fb4d8'],
    mesa: [0.9, -0.3, 0.36, '#d49a6c', 0.34, '#ffc890'], olympus: [0.36, -0.17, 0.36, '#dfe8dc', 0.3, '#fff6dc'], loch: [0.1, -0.1, 0.22, '#aab3ba', 0.46, '#dfe6ee'],
    frost: [-0.2, -0.12, 0.22, '#b4c6ea', 0.36, '#bfd8ff'], coast: [0, -0.34, 0.34, '#dccba6', 0.34, '#ffd9a0'], ember: [-0.6, -0.25, 0.3, '#6b2a20', 0.42, '#ff7a40']
  };
  const turnW = c => (c.turnT < 1 && c.state !== 'dying') ? 1 - 0.62 * Math.sin(Math.PI * c.turnT) : 1;   // how narrow a turning body looks
  const turnP = (c, u) => (c.turnT < 1 && c.state !== 'dying') ? 1 + 0.08 * Math.sin(Math.PI * c.turnT) * (1 - 2 * u) : 1;   // the near end of a turning body looms larger
  const HAZE = { embers: '#5a463c', rain: '#cdd5da', snow: '#ffffff', dust: '#d9b48c', swamp: '#9fb08a', spray: '#e6edf2' };

  /* ------------------------------------------------------------ the walkable world */
  const F = 1500;                                   // focal length of the hunter's eye, in panorama px
  let Cg = 300, Cb = 300, yH = 450, WZ = null;      // ground constant (and the same with head-bob), horizon row, this land's scenery
  const P = { x: 0, z: 0, seed: 1, ph: 0, amp: 0, noise: 0, hearT: 0, run: false };
  const sOf = d => zone.sFar + (1 - zone.sFar) * d, dOf = s => (s - zone.sFar) / (1 - zone.sFar);
  const scaleOf = c => c.def.mv === 'f' ? 0.34 + 0.46 * c.d : Math.max(0.05, sOf(c.d));
  let cells = null, plist = null, plistKey = '', gtex = {}, pimg = {}, pimgZone = '', warm = 0;
  const pmask = {};

  function setupWorld() {
    Cg = (zone.yNear - zone.yFar) * BH / (1 - zone.sFar); yH = zone.yNear * BH - Cg; Cb = Cg;
    WZ = (window.PROPS && window.PROPS.zones[zone.id]) || null;
    P.x = 0; P.z = 0; P.seed = (Math.random() * 2147483647) | 0; P.ph = 0; P.amp = 0; P.noise = 0; P.hearT = 0; P.run = false;
    cells = [new Map(), new Map()]; plist = null; plistKey = ''; gtex = {};
    if (pimgZone !== zone.id) { pimg = {}; pimgZone = zone.id; warm = 0; }
    if (WZ) for (const L of [WZ.trees, WZ.under]) if (L && !L.tot) L.tot = L.kinds.reduce((a, q) => a + q[1], 0);
  }
  function h32(i, j, m) {
    let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(m + 1, 974634421) + P.seed) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function cellProp(li, i, j) {                     // the tree, rock or plant standing in one cell of the land, if any
    const map = cells[li], key = (i + 32768) * 65536 + (j + 32768);
    let p = map.get(key); if (p !== undefined) return p;
    const L = li ? WZ.under : WZ.trees, b = li * 10; p = null;
    if (h32(i, j, b) < L.dens) {
      const x = (i + 0.15 + 0.7 * h32(i, j, b + 1)) * L.cell, z = (j + 0.15 + 0.7 * h32(i, j, b + 2)) * L.cell;
      const open = li ? x * x + z * z > 360000 : x * x + (z - 1700) * (z - 1700) > L.clear * L.clear;   // you start in a clearing
      if (open) {
        let r = h32(i, j, b + 3) * L.tot, kd = L.kinds[0];
        for (const q of L.kinds) { r -= q[1]; if (r <= 0) { kd = q; break; } }
        const sp = window.PROPS.sprites[kd[0]], H = kd[2] + (kd[3] - kd[2]) * h32(i, j, b + 4), Wd = H * sp.w / sp.h;
        p = { x, z, n: kd[0], sp, H, Wd, flip: h32(i, j, b + 5) < 0.5, solid: !li, rad: li ? 0 : Math.max(80, Wd * sp.tw * 0.36) };
      }
    }
    map.set(key, p); return p;
  }
  function visibleProps() {                         // everything standing in view, far to near
    const key = st.t + ':' + P.x + ':' + P.z;
    if (plist && plistKey === key) return plist;
    const out = []; plist = out; plistKey = key;
    if (!WZ) return out;
    for (let li = 0; li < 2; li++) {
      const L = li ? WZ.under : WZ.trees; if (!L) continue;
      const sMin = li ? Math.max(WZ.fade[0] + 0.01, 0.2) : WZ.fade[0] + 0.01, G = L.cell;
      const j0 = Math.floor((P.z + F / 2.6) / G), j1 = Math.floor((P.z + F / sMin) / G);
      for (let j = j0; j <= j1; j++) {
        const half = (BW / 2 + 900) * ((j + 1) * G - P.z) / F;
        const i0 = Math.floor((P.x - half) / G), i1 = Math.floor((P.x + half) / G);
        for (let i = i0; i <= i1; i++) {
          const p = cellProp(li, i, j); if (!p) continue;
          const rz = p.z - P.z; if (rz < F / 2.6) continue;
          const sc = F / rz; if (sc < sMin) continue;
          const w = p.Wd * sc, x = BW / 2 + (p.x - P.x) * sc;
          if (x + w < -60 || x - w > BW + 60) continue;
          out.push({ p, s: sc, d: dOf(sc), x, w, h: p.H * sc });
        }
      }
    }
    out.sort((a, b) => a.s - b.s);
    return out;
  }
  function propBox(q) {
    const base = yH + Cb * q.s + q.h * 0.02, tc = q.p.flip ? 1 - q.p.sp.tc : q.p.sp.tc;
    return { left: q.x - q.w * tc, top: base - q.h, base };
  }
  function propAt(bx, by) {                         // the nearest solid scenery covering a point of the view
    const list = visibleProps();
    for (let i = list.length - 1; i >= 0; i--) {
      const q = list[i]; if (!q.p.solid || q.s > 2.3) continue;
      const b = propBox(q); if (bx < b.left || bx > b.left + q.w || by < b.top || by > b.base) continue;
      const sp = q.p.sp; let u = (bx - b.left) / q.w; if (q.p.flip) u = 1 - u;
      let m = pmask[q.p.n];
      if (!m) { const bin = atob(sp.m); m = pmask[q.p.n] = new Uint8Array(bin.length); for (let e = 0; e < bin.length; e++) m[e] = bin.charCodeAt(e); }
      const mx = Math.min(sp.mw - 1, Math.floor(u * sp.mw)), my = Math.min(sp.mh - 1, Math.floor((by - b.top) / q.h * sp.mh)), bi = my * sp.mw + mx;
      if ((m[bi >> 3] >> (7 - (bi & 7))) & 1) return q;
    }
    return null;
  }
  const PLV = [[1, 0], [0.75, 0.15], [0.6, 0.32], [0.45, 0.5], [0.35, 0.68], [0.25, 0.85]];      // far scenery is drawn smaller and hazier
  function propImg(name, im, lv) {
    if (!lv && !WZ.amb) return im;
    const key = name + lv; let pc = pimg[key];
    if (!pc) {
      const L = LIGHT[zone.id] || LIGHT.pines, w = Math.max(8, Math.round(im.naturalWidth * PLV[lv][0])), h = Math.max(8, Math.round(im.naturalHeight * PLV[lv][0]));
      pc = pimg[key] = document.createElement('canvas'); pc.width = w; pc.height = h;
      const x = pc.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      if (WZ.amb) { x.globalCompositeOperation = 'multiply'; x.fillStyle = WZ.amb; x.fillRect(0, 0, w, h); }
      if (lv) { x.globalCompositeOperation = 'source-over'; x.fillStyle = hexA(L[3], Math.min(0.8, L[4] * 1.25 * PLV[lv][1])); x.fillRect(0, 0, w, h); }
      x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0, w, h);
    }
    return pc;
  }
  function drawProp(c, q, view) {
    const p = q.p, im = img('assets/p/' + p.n + '.webp'); if (!ok(im)) return;
    const b = propBox(q);
    if (b.left > view.x1 || b.left + q.w < view.x0 || b.top > view.y1 || b.base < view.y0) return;
    const f0 = WZ.fade[0] + 0.01, a = clamp((q.s - f0) / (f0 * 0.22), 0, 1) * clamp((2.6 - q.s) / 0.3, 0, 1); if (a <= 0) return;
    const lv = q.s > 0.75 ? 0 : q.s > 0.55 ? 1 : q.s > 0.42 ? 2 : q.s > 0.32 ? 3 : q.s > 0.24 ? 4 : 5, src = propImg(p.n, im, lv);
    if (p.solid) {
      const rw = Math.max(6, q.w * p.sp.tw * 0.62), sh = rw * 0.32;
      c.globalAlpha = a * 0.6; c.drawImage(shadowSprite(), q.x - rw, b.base - q.h * 0.02 - sh * 0.5, rw * 2, sh);
    }
    c.globalAlpha = a;
    if (p.flip) { c.save(); c.translate(b.left + q.w, b.top); c.scale(-1, 1); c.drawImage(src, 0, 0, q.w, q.h); c.restore(); }
    else c.drawImage(src, b.left, b.top, q.w, q.h);
    c.globalAlpha = 1;
  }

  /* the ground: one tile of each land's own earth, laid flat and drawn in perspective a few rows at a time */
  function gmip(tex, xs, ys) {
    const key = xs * 16 + ys; let m = gtex[key]; if (m) return m;
    const w = Math.max(4, tex.naturalWidth >> xs), h = Math.max(4, tex.naturalHeight >> ys);
    const src = document.createElement('canvas'); src.width = w; src.height = h;      // always a canvas: a pattern made straight from the picture file is re-read on every strip, which crawls
    const x = src.getContext('2d');
    if (xs || ys) {
      const from = ys ? gmip(tex, xs, ys - 1) : gmip(tex, xs - 1, 0);
      x.imageSmoothingQuality = 'high'; x.drawImage(from.src, 0, 0, from.w, from.h, 0, 0, w, h);
    } else x.drawImage(tex, 0, 0, w, h);
    return (gtex[key] = { src, pat: (cx || patCx).createPattern(src, 'repeat'), fx: w / tex.naturalWidth, fy: h / tex.naturalHeight, w, h });
  }
  function drawGround(c, lens, view) {
    const tex = img('assets/g/' + zone.id + '.jpg'); if (!WZ || !ok(tex)) return false;
    const sA = WZ.fade[0], sB = WZ.fade[1], zm = lens ? lensZ : 1, kk = k * zm, qx = tex.naturalWidth / WZ.g[0], qz = tex.naturalHeight / WZ.g[1];
    const yEnd = Math.min(view.y1, BH + 60), x0 = view.x0 - 2, xw = view.x1 - view.x0 + 4;
    let y = Math.max(view.y0, yH + Cb * sA);
    c.save();
    while (y < yEnd) {
      const s0 = (y - yH) / Cb, hb = (1.2 + 2.6 * Math.min(1, s0)) / zm, yc = y + hb / 2, sc = (yc - yH) / Cb;
      const sx = sc / qx, sy = sc * sc * Cb / (F * qz);                       // screen px per texel, across and into the distance
      const m = gmip(tex, clamp(Math.round(Math.log2(1 / (sx * kk)) - 0.4), 0, 3), clamp(Math.round(Math.log2(1 / (sy * kk)) - 0.4), 0, 7));
      const SX = sx / m.fx, SY = sy / m.fy;
      let tu = (P.x * qx * m.fx) % m.w; if (tu < 0) tu += m.w;
      let tv = (-(P.z + F / sc) * qz * m.fy) % m.h; if (tv < 0) tv += m.h;
      c.save();
      c.globalAlpha = clamp((sc - sA) / (sB - sA), 0, 1);
      c.translate(BW / 2, yc); c.scale(SX, SY); c.translate(-tu, -tv);
      c.fillStyle = m.pat; c.fillRect(tu + (x0 - BW / 2) / SX, tv - hb / 2 / SY, xw / SX, (hb + 0.8) / SY);
      c.restore();
      y += hb;
    }
    const L = LIGHT[zone.id] || LIGHT.pines, ya = yH + Cb * sA, yb = yH + Cb * sB, ye = yH + Cb * Math.max(0.85, sB + 0.35);
    const gr = c.createLinearGradient(0, ya, 0, ye);
    gr.addColorStop(0, hexA(L[3], 0)); gr.addColorStop((yb - ya) / (ye - ya), hexA(L[3], Math.min(0.6, L[4] * 1.05))); gr.addColorStop(1, hexA(L[3], 0));
    c.fillStyle = gr; c.fillRect(x0, ya, xw, ye - ya);
    c.restore();
    return true;
  }

  /* the hunter moved: everything in the land is seen from the new spot */
  function shiftWorld(dx, dz) {
    const far = WZ ? WZ.fade[0] + 0.005 : 0.1;
    for (const c of st.cr) {
      const mv = c.def.mv; if (mv === 's') continue;                           // swimmers live in the painted distance
      const fl = mv === 'f', sc = scaleOf(c);
      let rz = F / sc - ((c.state === 'charge' && dz < 0) ? 0 : dz);           // you cannot back away from a charge
      if (rz < F / 2.4) { if (c.state === 'charge' || c.state === 'dying') rz = F / 2.4; else { c.dead = true; continue; } }
      const s2 = F / rz;
      c.x = BW / 2 + ((c.x - BW / 2) / sc - dx) * s2;
      if (fl) { c.yy = yH - (yH - c.yy) * s2 / sc; c.d = (s2 - 0.34) / 0.46; if (s2 < 0.14 || s2 > 1.5) c.dead = true; }
      else { c.d = dOf(s2); if (s2 < far) c.dead = true; }
    }
    const gl = st.glint;
    if (gl && !gl.got) { const sc = Math.max(0.05, sOf(gl.d)), rz = Math.max(F / 2.2, F / sc - dz), s2 = F / rz; gl.x = BW / 2 + ((gl.x - BW / 2) / sc - dx) * s2; gl.d = dOf(s2); }
    for (const p of st.fx) if (p.k !== 'rip') p.x -= dx * clamp((p.y - yH) / Cg, 0.1, 1.6);
    for (const f of st.fl) f.x -= dx * clamp((f.y - yH) / Cg, 0.1, 1.6);
  }
  function walk(dt) {
    const fwd = ((keys.w || keys.arrowup) ? 1 : 0) - ((keys.s || keys.arrowdown) ? 1 : 0), side = (keys.d ? 1 : 0) - (keys.a ? 1 : 0);
    const moving = !!(fwd || side) && !st.over, sneak = !!keys.c || st.scoped || st.cam;
    P.run = moving && !!keys.shift && !sneak && fwd > 0;
    P.amp += ((moving ? 1 : 0) - P.amp) * Math.min(1, dt * 8);
    const want = !moving ? 0 : P.run ? 2.2 : sneak ? 0.45 : 1;
    P.noise += (want - P.noise) * Math.min(1, dt * (want > P.noise ? 6 : 2.5));
    if (moving) {
      let v = P.run ? 860 : sneak ? 190 : 430; if (fwd < 0) v *= 0.6;
      const len = Math.hypot(fwd, side * 0.85), th = Math.atan2(camX + viewW / 2 - BW / 2, F), cs = Math.cos(th), sn = Math.sin(th);
      const f = fwd / len * v * dt, r = side * 0.85 / len * v * dt;             // you walk the way you are looking
      let nx = P.x + f * sn + r * cs, nz = P.z + f * cs - r * sn;
      if (WZ && WZ.trees) {                                                     // slide round trunks and boulders
        const G = WZ.trees.cell, ci = Math.floor(nx / G), cj = Math.floor(nz / G);
        for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
          const p = cellProp(0, i, j); if (!p) continue;
          const ex = nx - p.x, ez = nz - p.z, e = Math.hypot(ex, ez), R = p.rad + 640;
          if (e < R && e > 0.01) { nx = p.x + ex / e * R; nz = p.z + ez / e * R; }
        }
      }
      const dx = nx - P.x, dz = nz - P.z, dist = Math.hypot(dx, dz);
      if (dist > 0) {
        shiftWorld(dx, dz); P.x = nx; P.z = nz;
        const p0 = Math.floor(P.ph); P.ph += dist / 165;
        if (Math.floor(P.ph) !== p0 && Snd.step) Snd.step(P.run ? 0.34 : sneak ? 0.07 : 0.18, WZ ? WZ.step : 1000);
      }
    }
    Cb = Cg * (1 + 0.013 * P.amp * Math.sin(P.ph * Math.PI * 2));
    if (WZ && warm < WZ.all.length * PLV.length) {                               // get one haze level of one sprite ready per frame, so nothing hitches later
      const nm = WZ.all[(warm / PLV.length) | 0], im = img('assets/p/' + nm + '.webp');
      if (ok(im)) { propImg(nm, im, warm % PLV.length); warm++; }
    }
    P.hearT -= dt;
    if (P.hearT <= 0) { P.hearT = 0.3; if (P.noise > 0.1 && !st.over) hear(); }
  }
  function hear() {                                 // game within earshot of your footsteps
    const R = 2300 * P.noise * (Game.has('g_ghillie') ? 0.6 : 1);
    for (const c of st.cr) {
      const def = c.def, mv = def.mv;
      if (mv === 'p' || mv === 's' || def.rar === 'x' || c.state === 'dying' || c.state === 'charge' || c.state === 'flee' || c.state === 'retreat' || c.react > 0) continue;
      const sc = scaleOf(c), dist = Math.hypot((c.x - BW / 2) / sc, F / sc) * (mv === 'f' ? 1.5 : 1);
      if (dist > R) continue;
      let next = null;
      if (def.beh === 'sk') next = 'flee';
      else if (def.beh === 'ca') { if (dist < R * 0.75 && Math.random() < 0.5) next = 'flee'; }
      else if (st.safeT <= 0 && dist < R * 0.6 && Math.random() < 0.3) next = 'charge';
      if (!next) continue;
      if (next === 'flee') { c.dir = c.x >= BW / 2 ? 1 : -1; tip('Your footsteps carry. Walk, do not run — hold C to sneak, and stand still to let game settle.', 6, 'steps'); }
      else { if (def.snd) Snd.play(def.snd, { vol: 0.85 }); tip('The ' + def.name + ' heard you — it is charging! Drop it before it reaches you.', 4, 'charge'); }
      c.next = next; c.react = 0.15 + Math.random() * 0.3;
    }
  }
  function farA(cr) {                               // creatures melt into the haze at the far edge of the land
    const sc = scaleOf(cr); if (cr.def.mv === 'f') return clamp((sc - 0.14) / 0.08, 0, 1);
    if (!WZ) return 1;
    const a = WZ.fade[0] + 0.005, b = Math.min(WZ.fade[1], zone.sFar);
    return clamp((sc - a) / (b - a), 0, 1);
  }

  /* ------------------------------------------------------------ setup */
  function resize() {
    if (!cv) return;
    pr = Math.min(window.devicePixelRatio || 1, 2);
    if (window.innerWidth * pr > 1920) pr = 1920 / window.innerWidth;
    W = cv.width = Math.round(window.innerWidth * pr);
    Hh = cv.height = Math.round(window.innerHeight * pr);
    k = Math.max(Hh / BH, W / BW);
    viewW = W / k;
    maxCamX = Math.max(0, BW - viewW);
    camY = Math.max(0, (BH - Hh / k) * 0.55);
    camX = clamp(camX, 0, maxCamX);
    vig = null;
  }

  function buildFg() {
    const top = Math.round(zone.fgTop * BH), h = BH - top;
    fg = document.createElement('canvas'); fg.width = BW; fg.height = h; fg._top = top;
    const c = fg.getContext('2d');
    c.drawImage(bgImg, 0, top, BW, h, 0, 0, BW, h);
    c.globalCompositeOperation = 'destination-in';
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(Math.min(0.6, 70 / h), 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,1)');
    c.fillStyle = g; c.fillRect(0, 0, BW, h);
  }

  Hunt.preload = function (zid) {
    const z = D.ZONES.find(q => q.id === zid);
    const wz = window.PROPS && window.PROPS.zones[zid];
    const all = [img('assets/bg/' + zid + '.jpg')].concat(z.list.map(c => img('assets/c/' + c.id + '.webp')))
      .concat(z.list.filter(c => AN(c.id)).map(c => img('assets/a/' + c.id + '.webp')))
      .concat(wz ? [img('assets/g/' + zid + '.jpg')].concat(wz.all.map(q => img('assets/p/' + q + '.webp'))) : []);
    return new Promise(res => {
      let left = all.length, done = false;
      const fin = () => { if (!done) { done = true; res(); } };
      const one = () => { if (--left <= 0) fin(); };
      all.forEach(i => { if (i.complete) one(); else { i.addEventListener('load', one, { once: true }); i.addEventListener('error', one, { once: true }); } });
      setTimeout(fin, 12000);
    });
  };

  Hunt.start = function (zid) {
    cv = $('cv'); cx = cv.getContext('2d');
    zone = D.ZONES.find(q => q.id === zid);
    bgImg = img('assets/bg/' + zid + '.jpg'); fg = null;
    setupWorld();
    Hunt.preload(zid);
    const S = Game.S, w = Game.wstats(S.weapon);
    const dur = 120 + (Game.has('g_satchel') ? 30 : 0);
    const want = {}; (Game.wantedIn ? Game.wantedIn(zid) : []).forEach(q => { want[q.c.id] = { name: q.name, need: q.need, gold: q.gold, bonus: q.bonus, ren: q.ren, ready: q.ready }; });
    st = {
      want, wantT: 0,
      t: 0, time: dur, dur, cr: [], wx: [], fx: [], fl: [], bag: [], gold: 0, ren: 0, shots: 0, hits: 0,
      w, ammo: w.mag, reloadT: 0, cycT: 0, autoR: 0, scoped: false, breath: 1, winded: false, holding: false,
      kickX: 0, kickY: 0, shake: 0, safeT: 0, zf: 0.85, flashT: 0, hurtT: 0, slow: 0, light: 0,
      mx: W / 2, my: Hh / 2, sx: W / 2, sy: Hh / 2, spawnT: 0.2, callCd: 0, tips: {}, tipT: 0,
      over: false, paused: false, uniqueT: -1, uniqueSeen: false, glintT: -1, glint: null, loot: { bolts: 0, parts: 0, mods: [] }, trig: false,
      kc: null, optic: Game.has('g_optic'), maxC: 5 + (Game.has('g_boots') ? 2 : 0), banners: [], bannerT: 0, tagId: null, started: false,
      cam: false, cz: 2, film: 8, pics: [], shutT: 0, camCd: 0, camA: null, camAT: 0, pol: null
    };
    resize();
    camX = maxCamX / 2;
    // one-of-a-kind sighting?
    const u = zone.unique;
    if (u && !S.uniq[u.id]) {
      const pity = S.pityU[zid] || 0;
      let ch = 0.2 + 0.16 * pity;
      if (S.judge) ch = Math.max(ch, 0.75);
      if (Math.random() < ch) st.uniqueT = rnd(0.22, 0.55) * dur;
    }
    // a relic glinting somewhere in the grass? Every land has its own, and they can be found again and again
    { const pity = S.pityR[zid] || 0; if (Math.random() < 0.3 + 0.25 * pity || (S.judge && Math.random() < 0.6)) st.glintT = rnd(0.15, 0.6) * dur; }
    initWeather();
    for (let i = 0; i < 3; i++) spawn(pickDef(false), { inside: true });
    hudInit();
    $('hud').classList.remove('hidden'); cv.classList.remove('hidden');
    Hunt.active = true;
    Snd.music(null); Snd.amb('amb_' + zid);
    lastT = performance.now();
    cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    if (!S.tutW) { tip('Walk with W A S D  ·  SHIFT runs (loud)  ·  C sneaks  ·  RIGHT-CLICK scope  ·  LEFT-CLICK fire  ·  trees hide game and stop bullets', 10); S.tut = 1; S.tutW = 1; Game.save(); }
    else tip(zone.name + ' — good hunting.', 3);
  };

  Hunt.stop = function () {
    Hunt.active = false; cancelAnimationFrame(raf);
    Snd.heartbeat(false);
    $('hud').classList.add('hidden'); if (cv) cv.classList.add('hidden');
    $('h-pause').classList.add('hidden'); document.body.classList.remove('scoped');
  };

  function finish() {
    if (st.over) return;
    st.over = true; st.cam = false; st.scoped = false; document.body.classList.remove('scoped');
    const res = { zone: zone.id, bag: st.bag, gold: st.gold, ren: st.ren, shots: st.shots, hits: st.hits, loot: st.loot, glint: !!(st.glint && st.glint.got), pics: st.pics, uniqueSeen: st.uniqueSeen, uniqueDue: st.uniqueT >= 0 || st.uniqueSeen };
    setTimeout(() => { Hunt.stop(); Game.endHunt(res); }, 900);
  }

  /* ------------------------------------------------------------ weather */
  const WX = {
    pollen: { n: 70, col: '255,244,200' }, fireflies: { n: 60, col: '220,255,120' }, swamp: { n: 46, col: '190,255,140' },
    dust: { n: 60, col: '225,180,130' }, petals: { n: 46, col: '255,230,235' }, rain: { n: 240, col: '200,215,235' },
    snow: { n: 200, col: '255,255,255' }, spray: { n: 60, col: '235,240,245' }, embers: { n: 110, col: '255,150,50' }
  };
  function initWeather() {
    st.wx = []; const cfg = WX[zone.fx]; if (!cfg) return;
    for (let i = 0; i < cfg.n; i++) st.wx.push(newWx(true));
  }
  function newWx(any) {
    const f = zone.fx, p = { x: rnd(0, BW), y: rnd(0, BH), ph: rnd(0, 6.28), s: rnd(0.6, 1.4) };
    if (f === 'rain') { p.vx = -160; p.vy = rnd(1100, 1500); }
    else if (f === 'snow') { p.vx = rnd(-30, 10); p.vy = rnd(40, 110); p.s = rnd(0.6, 2.2); }
    else if (f === 'embers') { p.vx = rnd(-20, 30); p.vy = rnd(-90, -30); if (!any) p.y = BH + 10; }
    else if (f === 'dust') { p.vx = rnd(120, 300); p.vy = rnd(-10, 10); p.y = rnd(BH * 0.45, BH); }
    else if (f === 'petals') { p.vx = rnd(30, 80); p.vy = rnd(20, 60); }
    else if (f === 'spray') { p.vx = rnd(60, 160); p.vy = rnd(-8, 8); p.y = rnd(BH * 0.3, BH * 0.7); p.s = rnd(2, 6); }
    else { p.vx = rnd(-12, 12); p.vy = rnd(-10, 10); if (f !== 'pollen') p.y = rnd(BH * 0.35, BH * 0.95); }
    return p;
  }
  function stepWeather(dt) {
    for (const p of st.wx) {
      p.ph += dt * 2; p.x += (p.vx + Math.sin(p.ph) * 12) * dt; p.y += (p.vy + Math.cos(p.ph * 0.7) * 6) * dt;
      if (p.x < -20) p.x = BW + 10; else if (p.x > BW + 20) p.x = -10;
      if (p.y > BH + 20) p.y = -10; else if (p.y < -20) p.y = BH + 10;
    }
    if (zone.fx === 'dust' && Math.random() < dt * 0.09) st.light = 1;
    st.light = Math.max(0, st.light - dt * 2.5);
  }
  function drawWeather(c, view, lens) {
    const f = zone.fx, cfg = WX[f]; if (!cfg) return;
    const all = st.wx, vis = [];
    for (const p of all) if (p.x > view.x0 - 40 && p.x < view.x1 + 40 && p.y > view.y0 - 40 && p.y < view.y1 + 40) vis.push(p);
    c.save();
    if (f === 'rain') {
      c.strokeStyle = 'rgba(' + cfg.col + ',' + (lens ? 0.2 : 0.32) + ')'; c.lineWidth = lens ? 0.55 : 1.3; c.beginPath();
      for (const p of vis) { c.moveTo(p.x, p.y); c.lineTo(p.x - 5, p.y + 34); } c.stroke();
    } else if (f === 'fireflies' || f === 'swamp' || f === 'embers') {
      c.globalCompositeOperation = 'lighter';
      for (const p of vis) {
        const a = f === 'embers' ? 0.75 : 0.35 + 0.65 * Math.max(0, Math.sin(p.ph * 1.3));
        const r = (f === 'embers' ? 2.2 : 2.6) * p.s;
        c.fillStyle = 'rgba(' + cfg.col + ',' + (a * 0.22).toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, r * 3.2, 0, 6.3); c.fill();
        c.fillStyle = 'rgba(' + cfg.col + ',' + a.toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.3); c.fill();
      }
    } else if (f === 'petals') {
      for (const p of vis) {
        c.fillStyle = 'rgba(' + cfg.col + ',0.8)'; c.beginPath();
        c.ellipse(p.x, p.y, 5 * p.s, 2.4 * p.s, p.ph, 0, 6.3); c.fill();
      }
    } else if (f === 'dust' || f === 'spray') {
      for (const p of vis) {
        c.fillStyle = 'rgba(' + cfg.col + ',' + (f === 'dust' ? 0.25 : 0.10) + ')';
        c.beginPath(); c.ellipse(p.x, p.y, (f === 'dust' ? 9 : 26) * p.s, (f === 'dust' ? 1.6 : 7) * p.s, 0, 0, 6.3); c.fill();
      }
    } else {
      for (const p of vis) {
        c.fillStyle = 'rgba(' + cfg.col + ',' + (f === 'snow' ? 0.85 : 0.45) + ')';
        c.beginPath(); c.arc(p.x, p.y, (f === 'snow' ? 2 : 1.7) * p.s, 0, 6.3); c.fill();
      }
    }
    c.restore();
  }

  /* ------------------------------------------------------------ creatures */
  function pickDef(mythicOnly) {
    const S = Game.S;
    const onScreen = {}; st.cr.forEach(c => { onScreen[c.id] = (onScreen[c.id] || 0) + 1; });
    const hasL = st.cr.some(c => c.def.rar === 'l'), hasS = st.cr.some(c => c.def.mv === 's' || c.def.mv === 'p');
    const pool = zone.list.filter(c => c.rar !== 'x' && !(mythicOnly && c.rar === 'g') &&
      !(c.rar === 'l' && (hasL || onScreen[c.id] || st.t < 12)) && !((c.mv === 's' || c.mv === 'p') && hasS) && (onScreen[c.id] || 0) < 2 && (c.mv !== 's' || zone.water));
    const cnt = {}; pool.forEach(c => { cnt[c.rar] = (cnt[c.rar] || 0) + 1; });
    let tot = 0; const ws = pool.map(c => {
      let w = D.RAR[c.rar].w; if (c.rar === 'l') w = 1.9;
      if (S.judge && c.rar !== 'g') w *= 1.6;
      w /= cnt[c.rar]; tot += w; return w;
    });
    let r = Math.random() * tot;
    for (let i = 0; i < pool.length; i++) { r -= ws[i]; if (r <= 0) return pool[i]; }
    return pool[0] || zone.list[0];
  }

  function spawn(def, o) {
    if (!def) return null; o = o || {};
    const gauss = (Math.random() + Math.random() + Math.random()) / 3;
    const c = { def, id: def.id, hp: def.hp, t: rnd(0, 10), state: 'walk', flash: 0, alpha: 1, age: 0, idleT: 0, rot: 0,
      sizeF: 0.86 + gauss * 0.34, pace: rnd(0.85, 1.15), react: 0, life: 9999, grow: 1, rise: 1,
      an: AN(def.id), ph: Math.random(), fi: 0, pf: 0, xf: 0, still: false, settle: 0, sq: 1, lift: 0, drop: 0, vy: 0 };
    c.score = Math.round(55 + gauss * 45 + rnd(-2, 2)); c.score = clamp(c.score, 50, 100);
    const left = Math.random() < 0.5; c.dir = left ? 1 : -1;
    c.fi = frameOf(c);
    const m = 300;
    c.x = left ? -m : BW + m;
    if (o.inside) c.x = rnd(250, BW - 250);
    const big = def.sz > 430;
    if (def.mv === 'f') { c.d = rnd(0.2, 0.85); c.yy = lerp(zone.sky[0], zone.sky[1], Math.random()) * BH; }
    else if (def.mv === 's') { c.d = rnd(0.15, 0.9); c.x = rnd(350, BW - 350); c.rise = 0; c.state = 'rise'; c.life = rnd(16, 24); c.dir = Math.random() < 0.5 ? 1 : -1; }
    else if (def.mv === 'p') { c.d = rnd(0.35, 0.95); c.x = rnd(300, BW - 300); c.grow = 0.01; c.state = 'grow'; c.life = rnd(20, 28); }
    else c.d = big ? rnd(0.15, 0.75) : rnd(0.04, 1);
    c.dLo = big ? 0.15 : 0.04; c.dHi = big ? 0.75 : 1;
    c.vd = (def.mv === 'g' && def.rar !== 'x') ? rnd(0.015, 0.045) * (Math.random() < 0.5 ? -1 : 1) : 0;   // walks a diagonal, not a flat line
    if (WZ && def.mv === 'g' && def.rar !== 'x' && !o.inside && Math.random() < 0.5) {           // comes out of the haze ahead of you, not in from the side
      c.x = rnd(BW * 0.08, BW * 0.92); c.d = dOf(WZ.fade[1] + 0.03); c.vd = rnd(0.03, 0.055);
    }
    if (def.rar === 'x') { c.life = 48; c.d = def.mv === 'f' ? 0.7 : def.mv === 's' ? 0.5 : 0.55; if (def.mv === 's') c.life = 40; c.sizeF = 1.1; c.score = Math.round(rnd(88, 100)); }
    c.vdir = c.dir; c.vf = c.dir; c.turnT = 1;
    st.cr.push(c);
    if (def.rar === 'l' && !o.quiet) { Snd.play('alert_rare', { vol: 0.8 }); banner('l', 'Legendary creature nearby', Game.S.best[def.id] ? def.name : 'Something enormous is moving out there…', 3.2); if (def.snd) Snd.play(def.snd, { vol: 0.55, delay: 0.7 }); }
    else if (def.rar === 'r' && def.snd && Math.random() < 0.5) Snd.play(def.snd, { vol: 0.3 });
    return c;
  }

  function geom(c) {
    const sp = SPR[c.id], def = c.def, z = zone; let s, baseY;
    if (def.mv === 'f') { s = lerp(0.34, 0.8, c.d); baseY = c.yy; }
    else if (def.mv === 's') { s = lerp(0.5, 0.95, c.d); baseY = lerp(z.water[0], z.water[1], c.d) * BH; }
    else { s = Math.max(0.05, sOf(c.d)); baseY = yH + Cb * s; }
    const f = def.sz * c.sizeF * s / Math.max(sp.w, sp.h) * (def.mv === 'p' ? c.grow : 1);
    const w = sp.w * f, h = sp.h * f; let top, bob = 0;
    const moving = c.state !== 'idle' && c.state !== 'dying';
    if (def.mv === 'f') { bob = c.state === 'dying' ? 0 : Math.sin(c.t * (c.an ? 1.3 : 1.7)) * (c.an ? 8 : 16) * s; top = baseY - h / 2 + bob; }
    else if (def.mv === 'h') { bob = Math.sin(c.t * 2.6) * 10 * s; top = baseY - h * 1.22 + bob; }
    else if (def.mv === 's') { bob = Math.sin(c.t * 1.4) * 5 * s; top = baseY - h * c.rise + bob; }
    else if (def.mv === 'p') { top = baseY - h; }
    else { bob = (!c.an && moving) ? -Math.abs(Math.sin(c.t * (c.id === 'dullahan' ? 7 : 2.4))) * h * (c.id === 'dullahan' ? 0.03 : 0.012) : 0; top = baseY - h + bob; }
    return { s, baseY, w, h, left: c.x - w / 2, top };
  }

  const UQ_SPOT = 0.55;
  /* where a point of the creature is on screen: which = 1 the kill spot, 0 the head */
  function spot(c, g, which) {
    const def = c.def, a = c.an, sp = SPR[c.id]; let u, v, r;
    const z = which ? (window.MANZ && window.MANZ[def.id]) : null;
    if (a) {
      const sv = which && a.vp, p = (sv ? a.vp : a.hp)[c.fi] || a.hp[0];
      u = (p[0] - a.ax) / a.aw; v = (p[1] - a.ay) / a.ah; r = (sv ? a.vr : a.hr) * (g.w / a.aw);
    } else {
      const q = z || def.hd;
      u = q[0]; v = q[1]; r = q[2] * Math.max(sp.w, sp.h) * (g.w / sp.w);
    }
    if (def.mv === 'f') r *= 1.3;
    const xs = which && def.rar === 'x';            // a one-of-a-kind has a much smaller kill spot
    if (xs) r *= UQ_SPOT;
    if (which && st && st.w && st.w.spotF > 1) r *= xs ? 1 + (st.w.spotF - 1) * 0.5 : st.w.spotF;
    r = Math.max(r, xs ? 4.5 : 7);
    const P = def.mv === 'f' ? g.top + g.h / 2 : g.top + g.h;
    return { x: c.x + ((c.vf > 0 ? 1 - u : u) - 0.5) * g.w * turnW(c), y: P + (g.top + v * g.h - P) * turnP(c, u), r, special: !!z };
  }

  function hitTest(c, bx, by) {
    if (c.state === 'dying') return null;
    const g = geom(c), a = c.an;
    if (c.def.mv === 's' && by > g.baseY + 2) return null;
    let u = 0.5 + (bx - c.x) / (g.w * turnW(c)), v = (by - g.top) / g.h;
    if (c.vf > 0) u = 1 - u;
    if (c.turnT < 1) { const P = c.def.mv === 'f' ? g.top + g.h / 2 : g.top + g.h; v = ((by - P) / turnP(c, u) + P - g.top) / g.h; }
    // a little forgiveness for tiny / distant targets
    const pad = g.w < 60 ? 0.05 : 0.012;
    let hit = false;
    if (a) {
      const cu = a.ax + u * a.aw, cw = a.ay + v * a.ah, px = pad * a.aw, py = pad * a.ah;
      if (cu > -0.05 && cu < 1.05 && cw > -0.05 && cw < 1.05)
        hit = amaskAt(c.id, c.fi, cu, cw) || amaskAt(c.id, c.fi, cu + px, cw) || amaskAt(c.id, c.fi, cu - px, cw) || amaskAt(c.id, c.fi, cu, cw + py) || amaskAt(c.id, c.fi, cu, cw - py);
    } else if (u >= 0 && u <= 1 && v >= 0 && v <= 1) {
      hit = maskAt(c.id, u, v) || maskAt(c.id, u + pad, v) || maskAt(c.id, u - pad, v) || maskAt(c.id, u, v + pad) || maskAt(c.id, u, v - pad);
    }
    const vt = spot(c, g, 1), dv = Math.hypot(bx - vt.x, by - vt.y);
    const vital = dv < vt.r && (hit || dv < vt.r * 0.7);
    if (!hit && !vital) return null;
    let crit = false;
    if (!vital && vt.special) { const hd = spot(c, g, 0); crit = Math.hypot(bx - hd.x, by - hd.y) < hd.r; }
    return { vital, crit, g };
  }

  function stepDying(c, dt) {
    const def = c.def, mv = def.mv, myth = def.rar !== 'g'; c.dieT += dt;
    const g = geom(c);
    if (mv === 'f' && !def.spirit) {                     // shot out of the sky
      c.vy += 1500 * dt; c.yy += c.vy * dt * lerp(0.34, 0.8, c.d); c.x += c.dir * def.spd * 0.45 * dt;
      const floor = lerp(zone.yFar, zone.yNear, clamp(c.d, 0, 1)) * BH - g.h * 0.2;
      if (c.yy >= floor) {
        c.yy = floor;
        if (!c.landed) { c.landed = 1; puff(c.x, floor + g.h * 0.2, '170,150,120', 9); Snd.play('miss', { vol: 0.35, rate: 0.7 }); st.shake = Math.max(st.shake, def.sz > 330 ? 12 : 4); }
      } else c.rot += dt * 3.2;
      c.alpha = clamp((myth ? 2.0 : 2.4) - c.dieT, 0, 1);
    } else if (mv === 'h' || def.spirit) {
      c.alpha = clamp(1 - c.dieT / 0.9, 0, 1);
    } else if (mv === 's') {
      c.rise -= dt * 0.6; c.alpha = clamp(1.7 - c.dieT * 0.9, 0, 1);
      if (Math.random() < dt * 6) ripple(c);
      if (c.rise <= 0.02) c.alpha = 0;
    } else if (mv === 'p') {
      c.rot = Math.min(0.55, c.dieT * 1.3); c.sq = Math.max(0.45, 1 - c.dieT * 0.9); c.alpha = clamp(1.9 - c.dieT, 0, 1);
    } else {
      const e = Math.min(1, c.dieT / 0.38), q = 1 - (1 - e) * (1 - e);
      if (g.h > g.w * 1.2) { c.rot = 1.44 * q; c.lift = 0.3 * Math.sin(Math.min(1.44, c.rot)); }   // upright things go over backwards
      else {                                                                    // four legs buckle: the body drops and the head goes down
        const low = g.w > g.h * 2.2;
        c.drop = (low ? 0.1 : 0.3) * g.h * e * e; c.sq = 1 - (low ? 0.2 : 0.1) * q;
        c.rot = -(low ? 0.03 : 0.13) * Math.min(1, c.dieT / 0.55);
      }
      if (e >= 1 && !c.landed) { c.landed = 1; puff(c.x, g.baseY, '170,150,120', def.sz > 330 ? 12 : 6); if (def.sz > 330) st.shake = Math.max(st.shake, 10); }
      c.alpha = clamp((myth ? 2.0 : 2.5) - c.dieT, 0, 1);
    }
    if (myth) { const n = def.rar === 'x' ? 10 : 3; for (let i = 0; i < n; i++) if (Math.random() < dt * 60 * 0.5) mote(g.left + Math.random() * g.w, g.top + Math.random() * g.h, def.rar === 'x' ? '255,215,90' : '255,225,140'); }
    if (c.alpha <= 0) c.dead = true;
  }

  function stepCreature(c, dt) {
    if (c.slowT > 0 && c.state !== 'dying') {                 // frost rounds: the whole animal runs in slow motion
      c.slowT -= dt; dt *= c.slowF;
      if (Math.random() < dt * 30) { const g = geom(c); mote(g.left + Math.random() * g.w, g.top + Math.random() * g.h, '190,235,255'); }
    }
    if (c.burnT > 0 && c.state !== 'dying') { c.burnT -= dt; burnTick(c, dt); if (c.state === 'dying') return; }
    const def = c.def, z = zone, a = c.an; c.t += dt; c.age += dt; c.flash = Math.max(0, c.flash - dt);
    if (c.xf > 0) c.xf = Math.max(0, c.xf - dt);
    if (c.state === 'dying') { stepDying(c, dt); return; }
    if (c.dir !== c.vdir) { c.vdir = c.dir; c.turnT = c.turnT < 1 ? 1 - c.turnT : 0; }          // start (or reverse) a turn
    if (c.turnT < 1) c.turnT = Math.min(1, c.turnT + dt / (c.state === 'flee' || c.state === 'charge' ? 0.36 : 0.62));
    c.vf = c.turnT >= 0.5 ? c.vdir : -c.vdir;
    const tg = c.turnT < 1 ? (c.turnT < 0.5 ? 0 : (c.turnT - 0.5) * 2) : 1;                      // no ground covered until it has come round
    if (c.react > 0) { c.react -= dt; if (c.react <= 0 && c.next) { c.state = c.next; c.next = null; if (c.still) { c.still = false; c.pf = a.stand; c.xf = 0.2; c.ph = (a.rest + 0.01) / a.n; } } }
    const s = def.mv === 'f' ? clamp(0.34 + 0.46 * c.d, 0.1, 1.2) : Math.max(0.06, z.sFar + (1 - z.sFar) * Math.min(1, c.d));
    c.life -= dt;
    if (def.mv === 's') {
      if (c.state === 'rise') { c.rise = Math.min(0.97, c.rise + dt * 0.55); if (c.rise >= 0.97) c.state = 'walk'; if (c.age < dt * 1.5) { Snd.play('splash', { vol: 0.7 }); ripple(c); } }
      else if (c.state === 'flee' || c.life <= 0) { c.rise -= dt * (c.state === 'flee' ? 1.1 : 0.5); if (c.rise <= 0) c.dead = true; }
      else { c.x += c.dir * def.spd * dt * tg; if (c.x < 300 || c.x > BW - 300) c.dir *= -1; }
      if (Math.random() < dt * 1.2) ripple(c);
      advance(c, dt, c.state === 'flee' ? 1.6 : 1);
      return;
    }
    if (def.mv === 'p') {
      if (c.state === 'grow') { c.grow = Math.min(1, c.grow + dt * 1.4); if (c.grow >= 1) c.state = 'idle'; }
      else if (c.life <= 0) { c.grow -= dt * 1.2; if (c.grow <= 0.02) c.dead = true; }
      if (!a) c.rot = Math.sin(c.t * 1.3) * 0.05;
      advance(c, dt, 1);
      return;
    }
    const walker = !!a && def.mv === 'g' && !a.pp, base = def.spd * s * c.pace;
    const vn = walker ? natSpeed(c, geom(c)) : 0;
    let rate = 1, sp = 0;
    // walkers move exactly as far as their legs carry them, so feet never slide
    const go = (m, hi) => { if (!walker) { rate = m > 1.2 ? 1.5 : 1; return base * m; } const q = clamp(base * m * 1.4 / vn, 0.7, hi); rate = q; return vn * q; };
    if (c.state === 'idle') {
      c.idleT -= dt;
      if (walker && !c.still) {                       // finish the stride, then stand
        sp = go(1, 1.3); c.settle += dt;
        if (c.fi === a.rest || c.settle > a.dur * 1.2) { c.pf = c.fi; c.xf = 0.2; c.still = true; }
      }
      if (c.still) { sp = 0; rate = 0; }
      if (!a) c.rot *= 0.9;
      if (c.idleT <= 0 && (c.still || !walker)) {
        if (c.turn) { c.dir *= -1; c.turn = 0; c.idleT = 0.5; }                       // comes round on the spot before it sets off
        else { c.state = 'walk'; if (c.still) { c.still = false; c.pf = a.stand; c.xf = 0.2; c.ph = (a.rest + 0.01) / a.n; } }
      }
    } else if (c.state === 'walk') {
      sp = go(1, 1.3);
      if (def.mv !== 'f' && Math.random() < dt * 0.14 && c.x > 150 && c.x < BW - 150) { c.state = 'idle'; c.idleT = rnd(1.3, 3.4); c.settle = 0; c.turn = Math.random() < 0.25; }
      if (!a) c.rot = c.id === 'dullahan' ? Math.sin(c.t * 7) * 0.03 : def.mv === 'f' ? Math.sin(c.t * 0.9) * 0.05 : 0;
    } else if (c.state === 'flee') {
      sp = go(def.rar === 'x' || def.rar === 'l' ? 1.9 : 3.1, 2.3);
      if (def.mv === 'f') c.yy -= 46 * dt;
    } else if (c.state === 'charge') {
      const tx = camX + viewW / 2;
      c.d += dt * (def.mv === 'f' ? 0.36 : 0.32);
      c.x += clamp(tx - c.x, -1, 1) * Math.min(Math.abs(tx - c.x), 260 * dt);
      c.dir = tx > c.x + 80 ? 1 : tx < c.x - 80 ? -1 : c.dir;
      if (def.mv === 'f') c.yy = lerp(c.yy, BH * 0.5, dt * 1.2);
      rate = 1.6; sp = 0;
      if (c.d >= 1.42) maul(c);
    } else if (c.state === 'retreat') {
      c.d -= dt * 0.7; sp = go(2.4, 2.3);
      if (c.d <= 0.55) { c.state = (def.rar === 'x' || def.rar === 'l') ? 'walk' : 'flee'; }
    }
    if (def.mv === 'h') sp *= 0.7 + 0.6 * Math.sin(c.t * 3.1);
    sp *= tg; if (walker && tg < 1) rate *= 0.3 + 0.7 * tg;
    c.x += c.dir * sp * dt;
    if (def.mv === 'g' && sp > 0) {                                                             // drift nearer or farther; the frightened run for the horizon
      c.d += (c.state === 'flee' ? -0.07 : c.vd) * dt;
      if (c.d < c.dLo) c.vd = Math.abs(c.vd); else if (c.d > c.dHi) c.vd = -Math.abs(c.vd);     // heads back toward its range; your own walking can still close the gap
      if (WZ && sOf(c.d) < WZ.fade[0] + 0.005) c.dead = true;                                  // gone into the distance
    }
    advance(c, dt, rate);
    if (!a && def.mv === 'g' && (sp > 0 || c.state === 'charge') && Math.random() < dt * 10) {          // the few that glide kick up haze
      const g = geom(c);
      st.fx.push({ k: 'haze', x: c.x - c.dir * g.w * rnd(-0.3, 0.45), y: g.baseY - rnd(0, g.h * 0.05), vx: -c.dir * rnd(8, 36), vy: rnd(-24, -6), life: rnd(0.9, 1.7), t: 0, r: g.w * rnd(0.06, 0.12), col: HAZE[zone.fx] || '#b9b4a8' });
    }
    const edge = 620;
    if (def.rar === 'x' && c.life > 0) { if (c.x < 200 && c.dir < 0) c.dir = 1; else if (c.x > BW - 200 && c.dir > 0) c.dir = -1; }
    else if (def.rar === 'x' && c.state !== 'charge') { c.state = 'flee'; if (c.still) { c.still = false; c.ph = (a.rest + 0.01) / a.n; } }
    if (c.x < -edge || c.x > BW + edge || c.yy < -300) c.dead = true;
  }

  function maul(c) {
    st.time = Math.max(0.5, st.time - 8); st.hurtT = 1; st.shake = 30; st.safeT = 5;
    st.cr.forEach(o => { if (o !== c && o.state === 'charge') o.state = 'retreat'; });
    Snd.play(c.def.snd || 'growl', { vol: 1 }); Snd.play('hit', { vol: 1, rate: 0.6 });
    banner('bad', 'MAULED!', c.def.name + ' got to you first  ·  −8 seconds', 2.4);
    c.state = 'retreat';
  }

  function reactTo(c, hit, bx, radius) {
    const def = c.def; if (c.state === 'dying' || c.state === 'charge' || def.mv === 'p') return;
    const dist = Math.abs(c.x - bx);
    if (!hit && dist > radius) return;
    const delay = 0.1 + Math.random() * 0.15;
    let next = null;
    if (def.mv === 's') { if (def.beh !== 'ag' && hit) next = 'flee'; }
    else if (def.beh === 'sk') next = 'flee';
    else if (def.beh === 'ca') { if (hit || Math.random() < 0.3) next = 'flee'; }
    else { if (st.safeT > 0) next = null; else if (hit || (dist < radius * 0.4 && Math.random() < 0.22)) next = 'charge'; else if (Math.random() < 0.2) next = 'flee'; }
    if (!next) return;
    if (next === 'flee') { c.dir = c.x >= bx ? 1 : -1; if (def.rar === 'x') c.dir = c.x > BW / 2 ? -1 : 1; }
    if (next === 'charge') {
      if (def.snd) Snd.play(def.snd, { vol: 0.85 });
      tip('The ' + def.name + ' is charging! Drop it before it reaches you, or lose daylight.', 4, 'charge');
    }
    c.next = next; c.react = delay;
  }

  function ripple(c) {
    const g = geom(c);
    st.fx.push({ k: 'rip', x: c.x + rnd(-0.3, 0.3) * g.w, y: g.baseY, r: g.w * 0.2, life: 1.4, t: 0 });
  }
  function mote(x, y, col) { st.fx.push({ k: 'mote', x, y, vx: rnd(-22, 22), vy: rnd(-90, -30), life: rnd(0.7, 1.5), t: 0, col, r: rnd(1.6, 3.6) }); }
  function puff(x, y, col, n) { for (let i = 0; i < n; i++) st.fx.push({ k: 'puff', x, y, vx: rnd(-60, 60), vy: rnd(-110, -20), life: rnd(0.3, 0.7), t: 0, col, r: rnd(2, 5) }); }
  function floatTxt(x, y, txt, col, size) { st.fl.push({ x, y, txt, col, size: size || 26, t: 0, life: 1.6 }); }

  /* ------------------------------------------------------------ shooting */
  function swayAmp() {
    let a = (st.scoped ? 0.013 : st.cam ? 0.008 : 0.004) * Hh * (1 + 1.8 * P.amp);            // a moving rifle wanders
    if (Game.has('g_sticks')) a *= 0.5;
    a *= st.w.sway || 1;
    if (st.holding && !st.winded) a *= 0.1; else if (st.winded) a *= 1.5;
    return a;
  }
  function aimPt() {
    const A = swayAmp(), t = st.t;
    return {
      x: st.sx + (Math.sin(t * 1.1) * 0.6 + Math.sin(t * 2.3 + 1.3) * 0.4) * A + st.kickX,
      y: st.sy + (Math.cos(t * 0.9 + 0.5) * 0.6 + Math.sin(t * 2.7) * 0.4) * A + st.kickY
    };
  }
  function zoomF() { return Math.max(1.4, st.w.zoom * (st.optic ? 1.25 : 1) * st.zf); }

  function startReload() {
    if (st.reloadT > 0 || st.ammo >= st.w.mag) return;
    st.reloadT = st.w.reload; Snd.play('reload', { vol: 0.8, rate: 1.6 / Math.max(1.2, st.w.reload) * 1.0 });
  }

  function fire() {
    if (!st || st.over || st.paused) return;
    const w = st.w;
    if (st.reloadT > 0 || st.cycT > 0) return;
    if (st.ammo <= 0) { Snd.play('dry'); startReload(); return; }
    st.ammo--; st.cycT = w.cyc; st.shots++;
    Snd.play(w.snd, { vol: 1 });
    const a = aimPt();
    if (!st.scoped) { const r = Math.random() * 0.022 * Hh, an = Math.random() * 6.28; a.x += Math.cos(an) * r; a.y += Math.sin(an) * r; }
    const bx = a.x / k + camX, by = a.y / k + camY;
    const kk = w.kick * (Hh / 900);
    st.kickY -= kk * (st.scoped ? 1.1 : 0.7); st.kickX += rnd(-0.4, 0.4) * kk;
    st.flashT = 0.07; st.shake = Math.max(st.shake, w.kick * 0.35);
    let hitC = null;
    // relic glint
    if (st.glint && !st.glint.got) {
      const gl = st.glint; if (Math.hypot(bx - gl.x, by - glY(gl)) < 46) { collectRelic(); hudAmmo(); if (st.ammo <= 0) st.autoR = 0.3; return; }
    }
    const order = st.cr.slice().sort((p, q) => layer(q) - layer(p)), blk = w.pierce ? null : propAt(bx, by);   // plasma rounds burn straight through cover
    let hid = null;
    for (const c of order) {
      if (blk && layer(c) < blk.d) { if (!hid && hitTest(c, bx, by)) hid = c; continue; }      // behind a trunk or a rock: the round never gets there
      const r = hitTest(c, bx, by);
      if (r) { hitC = c; applyHit(c, r, bx, by); break; }
    }
    if (!hitC && blk) {
      puff(bx, by, '128,104,78', 10); Snd.play('miss', { vol: 0.55, rate: 0.62 });
      if (hid) { floatTxt(bx, by - 18, 'Blocked', '#d8c7a0', 22); tip('That round hit the ' + (blk.p.sp.h > blk.p.sp.w * 1.2 ? 'tree' : 'rock') + ' in front of it. Wait for the animal to step clear, or walk round for a clean line.', 5, 'blocked'); }
    } else if (!hitC) {
      const horizon = (zone.water ? zone.water[0] : zone.yFar - 0.04) * BH;
      if (by > horizon) { puff(bx, by, zone.water && by < zone.yFar * BH - 30 ? '230,240,250' : '170,150,120', 7); Snd.play('miss', { vol: 0.35 }); }
      else if (!blk) { hudAmmo(); if (st.ammo <= 0) st.autoR = 0.35; const r0 = w.noise * 1500 * (Game.has('g_ghillie') ? 0.5 : 1); st.cr.forEach(c => reactTo(c, false, bx, r0)); return; }   // into the sky: nothing to burst against
    }
    sideFx(bx, by, hitC);
    const radius = w.noise * 1500 * (Game.has('g_ghillie') ? 0.5 : 1);
    st.cr.forEach(c => { if (c !== hitC) reactTo(c, false, bx, radius); });
    hudAmmo();
    if (st.ammo <= 0) st.autoR = 0.35;
  }

  function layer(c) { return c.def.mv === 'f' ? dOf(0.34 + 0.46 * c.d) : c.def.mv === 's' ? -9 + c.d * 0.1 : c.d; }   // how near, on one scale with the scenery
  const glY = gl => yH + Cb * Math.max(0.05, sOf(gl.d)) - 8;

  function applyHit(c, h, bx, by) {
    const def = c.def, w = st.w;
    if (def.spirit && !w.arcane) {
      floatTxt(bx, by - 20, 'Passes straight through!', '#aef'); Snd.play('miss', { vol: 0.5 });
      tip('Spirits cannot be harmed by ordinary rounds. Fit Magic Bullets at the Workshop (they turn up in Fae Hollow, Blackmire Bayou and the Loch), or carry the Aether Lance.', 7, 'spirit');
      reactTo(c, true, bx, 0); return;
    }
    if (w.lv < def.lv) {
      Snd.play('ricochet', { vol: 0.9 }); puff(bx, by, '255,230,150', 8);
      floatTxt(bx, by - 20, 'DEFLECTED', '#ff8a6a', 30);
      tip('Your ' + w.name + ' is Level ' + w.lv + '. ' + (def.rar === 'x' ? def.name : 'The ' + def.name) + ' is Level ' + def.lv + ': raise your gun to Level ' + def.lv + ' at the Workshop with bolts and electric parts.', 7, 'lv' + def.lv);
      reactTo(c, true, bx, 0); return;
    }
    const noSilver = def.were && !w.silver;
    c.flash = 0.12; st.hits++;
    if (def.rar === 'x' && !(h.vital && !noSilver)) {   // a one-of-a-kind falls to its kill spot and to nothing else
      Snd.play('ricochet', { vol: 0.55, rate: 0.8 }); puff(bx, by, '255,225,140', 6);
      floatTxt(bx, by - 20, 'NO EFFECT', '#ff8a6a', 28);
      tip(Game.knows(def.id) ? 'Body shots do nothing to a one-of-a-kind. It falls only to its kill spot, ' + window.MAN[def.id][0] + ': the small red ring in your scope.'
        : 'Body shots do nothing to a one-of-a-kind. It falls only to its kill spot. Search the last site of this land on the World Map for its Field Manual page.', 8, 'xspot');
      reactTo(c, true, bx, 0); return;
    }
    Snd.play('hit', { vol: 0.9, rate: rnd(0.9, 1.1) });
    if (def.rar === 'x' && w.frost) affect(c, 0);          // frost still slows a one-of-a-kind, though nothing but the spot will drop it
    if (h.vital && !noSilver) {                          // the kill spot: one round, cleanly
      puff(bx, by, '255,225,140', 14);
      st.fx.push({ k: 'ring', x: bx, y: by, vx: 0, vy: 0, life: 0.55, t: 0, r: 9 });
      c.hp = 0; kill(c, true, bx, by); return;
    }
    let dmg = w.dmg * 0.6 * (h.crit ? 2 : 1);
    if (noSilver) {
      dmg *= 0.2; floatTxt(bx, by - 46, 'It regenerates!', '#cbb');
      tip('Were-beasts shrug off lead. Fit a Silver-Coated Barrel at the Workshop (Blackmire Bayou and the Loch hide them), or use the Silverthorn Crossbow.', 7, 'were');
    } else if (def.were) dmg *= w.wereF;
    c.hp -= dmg;
    if (!noSilver) affect(c, w.dmg * 0.6);
    puff(bx, by, def.rar === 'g' ? '200,180,150' : '255,225,140', 6);
    if (c.hp <= 0) { kill(c, false, bx, by); return; }
    if (!noSilver) floatTxt(bx, by - 20, (h.crit ? 'Head hit  ' : 'Wounded  ') + '−' + Math.round(dmg).toLocaleString(), '#ffb27a', 24);
    tip(Game.knows(def.id) ? 'Wounded, not killed. Its kill spot is ' + window.MAN[def.id][0] + ' — the red ring in your scope.'
      : 'Body shots only wound. Every creature has one kill spot — search the sites on the World Map for its Field Manual page.', 6, 'wound');
    if (c.state === 'charge') { c.d = Math.max(0.3, c.d - 0.22); floatTxt(bx, by - 46, 'Staggered!', '#ffd24a'); }
    else reactTo(c, true, bx, 0);
  }

  function kill(c, clean, bx, by) {
    const def = c.def, R = D.RAR[def.rar], S = Game.S;
    c.state = 'dying'; c.dieT = 0; c.vy = 0; c.fi = frameOf(c); c.xf = 0;
    const prev = S.best[def.id], first = !prev, knew = Game.knows(def.id);
    let gold = def.rar === 'x' ? def.gold                                     // a one-of-a-kind pays its posted bounty: every kill is a kill shot, so no multipliers but the photograph
      : def.gold * (0.8 + (c.score - 50) / 50 * 0.5) * (clean ? 1.5 : 1);
    if (first && def.rar !== 'g' && def.rar !== 'x') gold *= 2;
    if (c.photo) gold *= 1.25;                      // documented on film before the shot
    gold = Math.max(5, Math.round(gold / 5) * 5);
    const ren = Math.round(R.renown * (first && def.rar !== 'x' ? 3 : 1));
    const record = !first && c.score > prev.s;
    st.bag.push({ id: def.id, gold, ren, crit: clean, score: c.score, first, record, doc: !!c.photo });
    st.gold += gold; st.ren += ren;
    Game.recordKill(def.id, c.score, gold, ren);
    const g = geom(c);
    if (clean) {
      floatTxt(bx, by - 26, 'KILL SHOT', '#ffd24a', def.rar === 'g' ? 28 : 36);
      if (def.rar !== 'g') { const d = def.rar === 'x' ? 2.4 : def.rar === 'l' ? 1.5 : def.rar === 'r' ? 1.0 : 0.7; st.kc = { x: bx, y: by, t: 0, d }; st.slow = Math.max(st.slow, d); }
    }
    floatTxt(c.x, g.top - 10, '+' + gold.toLocaleString() + ' gold', '#ffe07a', def.rar === 'g' ? 24 : 32);
    if (ren) floatTxt(c.x, g.top - 44, '+' + ren.toLocaleString() + ' renown', R.color, 24);
    feed(def, gold, clean, first);
    if (!knew) tip('Now you know where the ' + def.name + ' is weakest: ' + window.MAN[def.id][0] + '. Page added to your Field Manual.', 5);
    if (def.rar === 'x') {
      st.slow = Math.max(st.slow, 2.6); Snd.play('fanfare_unique', { vol: 1 }); Snd.play('dissolve', { vol: 0.8 });
      banner('x', 'ONE OF A KIND', def.name + '  ·  +' + gold.toLocaleString() + ' gold  ·  +' + ren.toLocaleString() + ' renown', 6);
      for (let i = 0; i < 90; i++) mote(g.left + Math.random() * g.w, g.top + Math.random() * g.h, '255,215,90');
    } else if (def.rar === 'l') {
      st.slow = Math.max(st.slow, 1.2); Snd.play('fanfare_rare', { vol: 1 }); Snd.play('dissolve', { vol: 0.7 });
      banner('l', 'LEGENDARY TROPHY', def.name + (first ? '  ·  new species!' : '') + '  ·  +' + gold.toLocaleString() + ' gold', 4.2);
    } else if (def.rar === 'r') {
      Snd.play('fanfare_rare', { vol: 0.6, rate: 1.12 }); Snd.play('dissolve', { vol: 0.6 });
      banner('r', 'RARE TROPHY', def.name + (first ? '  ·  new species!' : '') + '  ·  +' + gold.toLocaleString() + ' gold', 3.2);
    } else if (def.rar === 'u') {
      Snd.play('dissolve', { vol: 0.6 }); Snd.play('coin', { vol: 0.6, delay: 0.15 });
      if (first) banner('u', 'NEW SPECIES', def.name + ' added to your Trophy Lodge', 2.6);
    } else { Snd.play('coin', { vol: 0.5, delay: 0.1 }); if (first && knew) tip(def.name + ' bagged — common game earns gold but no Mythic Renown.', 4, 'game'); }
    if (def.drop) dropLoot(c, g);
    if (def.rar === 'x') { findMod(pickOne(zone.mods), c.x, g.top + g.h * 0.3, 'its hoard'); findMod(pickOne(D.MODS).id, c.x, g.top + g.h * 0.5, 'its hoard'); }
    hudBag();
  }

  function collectRelic() {
    const gl = st.glint; gl.got = true;
    findMod(pickOne(zone.mods), gl.x, glY(gl), 'it was glinting in the grass');
  }
  const pickOne = a => a[Math.floor(Math.random() * a.length)];
  const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)).join(',');
  function findMod(id, x, y, how) {                  // a relic: a weapon modification for the Workshop
    const m = D.M[id]; Game.giveMod(id); st.loot.mods.push(id);
    Snd.play('relic', { vol: 1 }); Snd.play('fanfare_rare', { vol: 0.45, delay: 0.3 });
    for (let i = 0; i < 46; i++) mote(x + rnd(-34, 34), y + rnd(-34, 20), rgb(m.col));
    floatTxt(x, y - 60, 'RELIC: ' + m.name, m.col, 28);
    banner('relic', 'RELIC FOUND', D.modIcon(id, 30) + ' ' + m.name + ' — ' + m.short + (how ? ' · ' + how : '') + '. Fit it in the Workshop.', 5.5);
  }
  function dropLoot(c, g) {                          // salvage: two creatures in every land carry bolts or electric parts
    const def = c.def, n = zone.n, rm = { g: 1, u: 1.5, r: 2.4, l: 3 }[def.rar] || 1;
    const amt = Math.max(1, Math.round((def.drop === 'bolts' ? 2 + 1.5 * n : 1.2 + 0.9 * n) * rm * rnd(0.8, 1.25)));
    Game.addRes(def.drop, amt); st.loot[def.drop] += amt;
    floatTxt(c.x, g.top - 78, '+' + amt + ' ' + (def.drop === 'bolts' ? (amt > 1 ? 'bolts' : 'bolt') : (amt > 1 ? 'electric parts' : 'electric part')), D.RES[def.drop].col, 24);
    Snd.play('coin', { vol: 0.4, rate: 0.7, delay: 0.25 });
    if (Math.random() < ({ g: 0.1, u: 0.18, r: 0.3, l: 0.4 }[def.rar] || 0.1)) findMod(pickOne(zone.mods), c.x, g.top + g.h * 0.4, 'the ' + def.name + ' was carrying it');
  }
  function affect(c, shot) {                         // flame and frost on whatever the round struck
    const w = st.w;
    if (w.frost) { c.slowT = 6; c.slowF = 1 / (1 + 0.6 * w.frost); if (c.state === 'charge') c.d = Math.max(0.3, c.d - 0.12); }
    if (w.flame && shot > 0 && c.def.rar !== 'x') { c.burnT = 4; c.burnD = Math.max(c.burnD || 0, shot * 0.25 * w.flame); }
  }
  function burnTick(c, dt) {
    c.hp -= c.burnD * dt;
    if (Math.random() < dt * 26) { const g = geom(c); st.fx.push({ k: 'mote', x: g.left + Math.random() * g.w, y: g.top + g.h * (0.15 + Math.random() * 0.75), vx: rnd(-12, 12), vy: rnd(-130, -50), life: rnd(0.35, 0.8), t: 0, col: Math.random() < 0.5 ? '255,130,30' : '255,205,80', r: rnd(2.6, 5.5) }); }
    if (c.hp <= 0) { c.burnT = 0; const g = geom(c); kill(c, false, c.x, g.top + g.h / 2); }
  }
  function splash(c, dmg, x, y, col) {               // blast and lightning damage obey the same rules as a round
    const def = c.def, w = st.w, g = geom(c);
    if (def.rar === 'x' || w.lv < def.lv || (def.spirit && !w.arcane)) { if (def.rar === 'x' || w.lv < def.lv) floatTxt(c.x, g.top - 6, def.rar === 'x' ? 'NO EFFECT' : 'DEFLECTED', '#ff8a6a', 20); if (w.frost && def.rar === 'x') affect(c, 0); reactTo(c, true, x, 0); return; }
    if (def.were) dmg *= w.silver ? w.wereF : 0.2;
    c.hp -= dmg; c.flash = 0.12;
    floatTxt(c.x + rnd(-24, 24), g.top - 6, '−' + Math.round(dmg).toLocaleString(), col, 20);
    if (c.hp <= 0) { kill(c, false, c.x, g.top + g.h / 2); return; }
    affect(c, dmg);
    reactTo(c, true, x, 0);
  }
  function sideFx(bx, by, hitC) {                    // fireball rounds burst, lightning stingers jump
    const w = st.w, shot = w.dmg * 0.6;
    if (w.boom) {
      const R = 70 + 35 * w.boom;
      st.fx.push({ k: 'boom', x: bx, y: by, vx: 0, vy: 0, life: 0.5, t: 0, r: R });
      puff(bx, by, '255,150,60', 12); Snd.play('shot_nitro', { vol: 0.45, rate: 0.55 });
      st.shake = Math.max(st.shake, 6 + 3 * Math.min(4, w.boom));
      for (const c of st.cr.slice()) {
        if (c.state === 'dying' || c.dead) continue;
        const g = geom(c), d = Math.hypot(c.x - bx, g.top + g.h / 2 - by) - Math.max(g.w, g.h) * 0.35;
        if (d <= R) splash(c, shot * 0.4 * w.boom * (1 - Math.max(0, d) / R * 0.5), bx, by, '#ffb02e');
      }
    }
    if (w.arc && hitC) {
      const near = st.cr.filter(c => c !== hitC && c.state !== 'dying' && !c.dead)
        .map(c => ({ c, d: Math.abs(c.x - hitC.x) + Math.abs(layer(c) - layer(hitC)) * 500 })).filter(o => o.d < 1200).sort((a, b) => a.d - b.d).slice(0, w.arc);
      let from = { x: bx, y: by };
      near.forEach(o => {
        const g = geom(o.c), to = { x: o.c.x, y: g.top + g.h * 0.45 };
        st.fx.push({ k: 'zap', x: from.x, y: from.y, x2: to.x, y2: to.y, vx: 0, vy: 0, life: 0.32, t: 0 });
        splash(o.c, shot * 0.5, to.x, to.y, '#ffe94a'); from = to;
      });
      if (near.length) { Snd.play('ricochet', { vol: 0.5, rate: 1.6 }); st.light = Math.max(st.light, 0.3); }
    }
  }

  function useCall() {
    if (!Game.has('g_calls') || st.callCd > 0 || st.over) return;
    st.callCd = 25; Snd.play('howl', { vol: 0.5, rate: 1.3 });
    const d = pickDef(true); if (d) { spawn(d); tip('You sound the call… something answers.', 3); }
  }

  /* ------------------------------------------------------------ HUD */
  function hudInit() {
    $('h-zone').textContent = zone.name;
    hudWeapon();
    $('h-feed').innerHTML = ''; $('h-banner').className = ''; $('h-banner').innerHTML = '';
    $('h-tip').classList.remove('show'); $('h-tag').classList.remove('show');
    $('h-keys').innerHTML = '<b>WASD</b> walk &nbsp; <b>Shift</b> run / steady &nbsp; <b>C</b> sneak &nbsp; <b>RMB</b> / <b>Space</b> scope &nbsp; <b>V</b> camera &nbsp; <b>Wheel</b> zoom &nbsp; <b>LMB</b> fire &nbsp; <b>R</b> reload' +
      (Game.has('g_calls') ? ' &nbsp; <b>Q</b> call' : '') + ' &nbsp; <b>1–6</b> weapon &nbsp; <b>Esc</b> camp';
    hudAmmo(); hudBag();
  }
  function hudWeapon() {
    const w = st.w, ks = Object.keys(w.mods).filter(q => w.mods[q] > 0);
    $('h-wname').innerHTML = w.name + ' <span class="hlv">Lv ' + w.lv + (w.ot ? ' ★' + w.ot : '') + '</span>' + (ks.length ? '<span class="hmods">' + ks.map(q => D.modIcon(q, 18, w.mods[q] > 1 ? w.mods[q] : null)).join('') + '</span>' : '');
    $('h-wimg').src = 'assets/w/' + w.id + '.jpg';
  }
  function hudAmmo() {
    let h = '';
    if (st.w.mag > 24) h = '<span class="anum">' + st.ammo + ' / ' + st.w.mag + '</span>';
    else for (let i = 0; i < st.w.mag; i++) h += '<i class="' + (i < st.ammo ? 'on' : '') + '"></i>';
    $('h-ammo').innerHTML = st.reloadT > 0 ? '<span class="rl">RELOADING…</span>' : h;
  }
  function hudBag() {
    $('h-gold').textContent = st.gold.toLocaleString();
    $('h-ren').textContent = st.ren.toLocaleString();
  }
  function feed(def, gold, crit, first) {
    const R = D.RAR[def.rar], el = document.createElement('div');
    el.className = 'fd'; el.style.borderColor = R.color;
    el.innerHTML = '<img src="assets/c/' + def.id + '.webp"><span><b style="color:' + R.color + '">' + def.name + '</b><br>' +
      (first ? '<em>NEW</em> ' : '') + (crit ? '<em class="cr">KILL SHOT</em> ' : '') + '+' + gold.toLocaleString() + 'g</span>';
    const f = $('h-feed'); f.prepend(el);
    while (f.children.length > 5) f.removeChild(f.lastChild);
    setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 6800);
  }
  function banner(cls, title, sub, dur) { st.banners.push({ cls, title, sub, dur }); if (cls === 'x' || cls === 'relic') { st.bannerT = 0; } }
  function stepBanner(dt) {
    st.bannerT -= dt;
    if (st.bannerT <= 0) {
      const b = st.banners.shift(), el = $('h-banner');
      if (b) { el.className = 'show b-' + b.cls; el.innerHTML = '<div class="bt">' + b.title + '</div><div class="bs">' + b.sub + '</div>'; st.bannerT = b.dur; }
      else if (el.className) { el.className = ''; }
    }
  }
  function tip(txt, dur, key) {
    if (key) { if (st.tips[key]) return; st.tips[key] = 1; }
    const el = $('h-tip'); el.textContent = txt; el.classList.add('show'); st.tipT = dur || 4;
  }

  /* ------------------------------------------------------------ main loop */
  function loop(now) {
    if (!Hunt.active) return;
    raf = requestAnimationFrame(loop);
    let rdt = Math.max(0, Math.min(0.05, (now - lastT) / 1000)); lastT = now;
    Snd.tick(rdt);
    if (st.paused) { draw(); return; }
    if (st.slow > 0) st.slow -= rdt;
    const dt = rdt * (st.slow > 0 ? 0.28 : 1);
    update(dt, rdt); draw();
  }

  function update(dt, rdt) {
    st.t += dt;
    if (!st.over) { st.time -= dt; if (st.time <= 0) { st.time = 0; banner('end', 'The light is fading', 'Time to head back to camp…', 2); finish(); } }
    // input
    const sm = 1 - Math.exp(-rdt * (st.scoped || st.cam ? 14 : 30));
    st.sx += (st.mx - st.sx) * sm; st.sy += (st.my - st.sy) * sm;
    const edge = W * 0.07; let pan = 0;
    if (st.mx < edge) pan = -(1 - st.mx / edge); else if (st.mx > W - edge) pan = (1 - (W - st.mx) / edge);
    if (keys.arrowleft) pan = -1; if (keys.arrowright) pan = 1;
    camX = clamp(camX + pan * (st.scoped || st.cam ? 380 : 900) * rdt, 0, maxCamX);
    walk(dt);
    st.holding = !!keys.shift && (st.scoped || st.cam);
    if (st.holding && !st.winded) { st.breath -= rdt * 0.26; if (st.breath <= 0) { st.breath = 0; st.winded = true; } }
    else { st.breath = Math.min(1, st.breath + rdt * 0.2); if (st.winded && st.breath > 0.35) st.winded = false; }
    Snd.heartbeat(st.holding && !st.winded);
    st.kickX *= Math.exp(-rdt * 7); st.kickY *= Math.exp(-rdt * 7);
    st.shake = Math.max(0, st.shake - rdt * 60); st.flashT -= rdt; st.hurtT = Math.max(0, st.hurtT - rdt * 0.9);
    if (st.cycT > 0) st.cycT -= rdt;
    if (st.trig && st.w.auto && !st.cam && !st.over && st.cycT <= 0 && st.reloadT <= 0 && st.ammo > 0) fire();   // full auto: keeps firing while the trigger is held
    if (st.camCd > 0) st.camCd -= rdt;
    if (st.shutT > 0) st.shutT -= rdt;
    if (st.pol) { st.pol.t += rdt; if (st.pol.t > 3.6) st.pol = null; }
    if (st.cam) { st.camAT -= rdt; if (st.camAT <= 0) { st.camAT = 0.12; st.camA = assess(camView()); } }
    if (!st.wantT && st.t > 7 && st.tipT <= 0 && !st.over) {
      st.wantT = 1;
      const names = Object.keys(st.want).filter(id => !st.want[id].ready).map(id => D.C[id].name);
      if (names.length) tip('Wanted on film in this land: ' + names.join(', ') + '. Press V for your camera.', 7);
    }
    if (!Game.S.tutC && st.t > 16 && st.tipT <= 0 && !st.over && !st.cam) {
      Game.S.tutC = 1; Game.save();
      tip('Press V to raise your camera. A photograph pays gold and goes in your Lodge album, and a trophy photographed before the shot is worth 25% more.', 9);
    }
    if (st.autoR > 0) { st.autoR -= rdt; if (st.autoR <= 0) startReload(); }
    if (st.reloadT > 0) { st.reloadT -= rdt; if (st.reloadT <= 0) { st.ammo = st.w.mag; hudAmmo(); } else if (!st._rl) { st._rl = 1; hudAmmo(); } } else st._rl = 0;
    if (st.callCd > 0) st.callCd -= dt;
    if (st.safeT > 0) st.safeT -= dt;
    if (st.kc) { st.kc.t += rdt; if (st.kc.t >= st.kc.d) st.kc = null; }
    // spawning
    st.spawnT -= dt;
    const alive = st.cr.filter(c => c.state !== 'dying').length;
    if (st.spawnT <= 0 && !st.over) {
      st.spawnT = rnd(1.5, 3.3) * (Game.has('g_boots') ? 0.75 : 1);
      if (alive < st.maxC) spawn(pickDef(false));
    }
    if (st.uniqueT >= 0 && st.dur - st.time >= st.uniqueT && !st.over) {
      st.uniqueT = -1; st.uniqueSeen = true;
      const u = zone.unique; spawn(u, { quiet: true });
      Snd.play('alert_rare', { vol: 1 }); if (u.snd) Snd.play(u.snd, { vol: 0.9, delay: 0.6 });
      banner('x', 'A ONE-OF-A-KIND CREATURE', (Game.S.best[u.id] ? u.name : 'Something that exists only once') + ' has been sighted!', 5);
      st.time += 12;
      tip('Photograph it first: press V. Then make the shot count. A one-of-a-kind falls only to its kill spot, and that spot is small.', 9);
    }
    if (st.glintT >= 0 && st.dur - st.time >= st.glintT && !st.over) {
      st.glintT = -1;
      const d = rnd(0.35, 0.95);
      st.glint = { x: rnd(camX + viewW * 0.2, camX + viewW * 0.8), d, t: 0 };
      Snd.play('relic', { vol: 0.5, rate: 1.4 });
      tip('Something glints on the ground… walk to a clear line and put a round next to it to investigate.', 6);
    }
    if (st.glint) st.glint.t += dt;
    for (const c of st.cr) stepCreature(c, dt);
    st.cr = st.cr.filter(c => !c.dead);
    stepWeather(dt);
    for (const p of st.fx) { p.t += dt; if (p.k !== 'rip') { p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'puff') p.vy += 260 * dt; } }
    st.fx = st.fx.filter(p => p.t < p.life);
    for (const f of st.fl) { f.t += dt; f.y -= 34 * dt; }
    st.fl = st.fl.filter(f => f.t < f.life);
    stepBanner(rdt);
    if (st.tipT > 0) { st.tipT -= rdt; if (st.tipT <= 0) $('h-tip').classList.remove('show'); }
    // HUD clock
    const sec = Math.ceil(st.time);
    if (sec !== st._sec) { st._sec = sec; $('h-clock').textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0'); $('h-clock').classList.toggle('low', sec <= 15); }
    $('h-time').style.width = clamp(st.time / st.dur, 0, 1) * 100 + '%';
    $('h-breath').style.opacity = st.scoped || st.cam ? 1 : 0;
    $('h-breath').firstChild.style.width = st.breath * 100 + '%';
    $('h-breath').classList.toggle('winded', st.winded);
    // aim tag
    const tag = $('h-tag');
    if (st.scoped && !st.kc) {
      const a = aimPt(), bx = a.x / k + camX, by = a.y / k + camY; let found = null, fh = null;
      const order = st.cr.slice().sort((p, q) => layer(q) - layer(p)), blk = propAt(bx, by);
      for (const c of order) { if (blk && layer(c) < blk.d) break; const h = hitTest(c, bx, by); if (h) { found = c; fh = h; break; } }
      if (found) {
        const def = found.def, R = D.RAR[def.rar], known = Game.knows(def.id), on = known && fh.vital;
        const key = def.id + (found.hp < def.hp ? Math.ceil(found.hp / def.hp * 20) : 'f') + (on ? 'v' : '');
        if (st.tagId !== key) {
          st.tagId = key;
          const warn = st.w.lv < def.lv ? '<span class="warn">Level ' + def.lv + ' — your gun is Level ' + st.w.lv + '</span>' : (def.spirit && !st.w.arcane) ? '<span class="warn">Spirit — needs Magic Bullets</span>'
            : (def.were && !st.w.silver) ? '<span class="warn">Needs silver</span>' : '';
          tag.innerHTML = '<b style="color:' + R.color + '">' + (known ? def.name : '??? — unknown species') + '</b><span class="rr">' + R.name + ' · Level ' + def.lv + (def.rar === 'g' ? ' · no renown' : '') + (def.drop && known ? ' · carries ' + (def.drop === 'bolts' ? 'bolts' : 'electric parts') : '') + '</span>' + warn +
            (known ? '<span class="vt' + (on ? ' on' : '') + '">' + (on ? '● On the kill spot' : (def.rar === 'x' ? 'Falls only to: ' : 'Kill shot: ') + window.MAN[def.id][0]) + '</span>' : '<span class="vt unk">' + (def.rar === 'x' ? 'Kill spot unknown — and nothing else will drop it' : 'Kill spot unknown — no Field Manual page') + '</span>') +
            (found.hp < def.hp ? '<div class="hpb"><i style="width:' + clamp(found.hp / def.hp, 0, 1) * 100 + '%"></i></div>' : '');
        }
        tag.classList.add('show');
      } else { tag.classList.remove('show'); st.tagId = null; }
    } else { tag.classList.remove('show'); st.tagId = null; }
  }

  /* ------------------------------------------------------------ drawing */
  const glowC = {}; let shadowC = null;
  function glowSprite(hex) {
    let g = glowC[hex];
    if (!g) {
      g = glowC[hex] = document.createElement('canvas'); g.width = g.height = 128;
      const x = g.getContext('2d'), gr = x.createRadialGradient(64, 64, 6, 64, 64, 64);
      gr.addColorStop(0, hexA(hex, 1)); gr.addColorStop(1, hexA(hex, 0)); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    return g;
  }
  function shadowSprite() {
    if (!shadowC) {
      shadowC = document.createElement('canvas'); shadowC.width = shadowC.height = 128;
      const x = shadowC.getContext('2d'), gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
      gr.addColorStop(0, 'rgba(0,0,0,0.78)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    return shadowC;
  }
  /* the current frame, lit for this land (shade under the body, sky light on top, haze with distance), plus its outline for the cast shadow */
  function bake(cr, src, sx, sy, sw, sh, a) {
    const def = cr.def, L = LIGHT[zone.id] || LIGHT.pines, plain = !!(def.spirit || def.glow || def.mv === 's');
    const hz = plain ? 0 : Math.round((1 - clamp(cr.d, 0, 1)) * 10), key = cr.fi * 32 + hz;
    if (cr.bk === key) return;
    cr.bk = key;
    if (!cr.cv) {
      cr.cv = document.createElement('canvas'); cr.cv.width = sw; cr.cv.height = sh; cr.cx = cr.cv.getContext('2d');
      const q = 112 / Math.max(sw, sh); cr.sv = document.createElement('canvas'); cr.sv.width = Math.max(8, Math.round(sw * q)); cr.sv.height = Math.max(8, Math.round(sh * q)); cr.sx = cr.sv.getContext('2d');
    }
    const x = cr.cx; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, sw, sh); x.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    if (!plain) {
      x.globalCompositeOperation = 'source-atop';
      const y0 = a ? a.ay * sh : 0, hh = a ? a.ah * sh : sh;
      if (def.mv !== 'f') { const g1 = x.createLinearGradient(0, y0 + hh * 0.45, 0, y0 + hh); g1.addColorStop(0, 'rgba(8,6,12,0)'); g1.addColorStop(1, 'rgba(8,6,12,0.3)'); x.fillStyle = g1; x.fillRect(0, y0 + hh * 0.45, sw, hh * 0.55 + 2); }
      const g2 = x.createLinearGradient(0, y0, 0, y0 + hh * 0.5); g2.addColorStop(0, hexA(L[5], 0.17)); g2.addColorStop(1, hexA(L[5], 0)); x.fillStyle = g2; x.fillRect(0, y0, sw, hh * 0.5);
      if (hz) { x.fillStyle = hexA(L[3], L[4] * hz / 10); x.fillRect(0, 0, sw, sh); }
      x.globalCompositeOperation = 'source-over';
    }
    const q = cr.sx, w2 = cr.sv.width, h2 = cr.sv.height;
    q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w2, h2); q.drawImage(src, sx, sy, sw, sh, 0, 0, w2, h2);
    q.globalCompositeOperation = 'source-in'; q.fillStyle = '#000'; q.fillRect(0, 0, w2, h2);
  }
  /* draw a sprite; pz > 0 swings the head end toward the camera, in perspective */
  function blit(c, src, ox, oy, w, h, pz, ax, aw) {
    if (!pz) { c.drawImage(src, ox, oy, w, h); return; }
    const N = 32, sw = src.width, sh = src.height;
    for (let i = 0; i < N; i++) {
      const x0 = Math.round(sw * i / N), x1 = Math.round(sw * (i + 1) / N), f = 1 + pz * (1 - 2 * ((i + 0.5) / N - ax) / aw);
      c.drawImage(src, x0, 0, x1 - x0, sh, ox + w * i / N, oy * f, w / N + 0.7, h * f);
    }
  }
  function drawCreature(c, cr, lens, view) {
    const def = cr.def, a = cr.an, mv = def.mv, dying = cr.state === 'dying';
    const sheet = a ? img('assets/a/' + cr.id + '.webp') : null, im = img('assets/c/' + cr.id + '.webp');
    const useA = !!a && ok(sheet); if (!useA && !ok(im)) return;
    const g = geom(cr), big = Math.max(g.w, g.h);
    if (g.left - big * 1.2 > view.x1 || g.left + g.w + big * 1.2 < view.x0 || g.top - big * 0.9 > view.y1 || g.top + g.h + big * 0.9 < view.y0) return;
    const L = LIGHT[zone.id] || LIGHT.pines, f = cr.fi;
    if (useA) bake(cr, sheet, (f % a.cols) * a.cw, Math.floor(f / a.cols) * a.ch, a.cw, a.ch, a); else bake(cr, im, 0, 0, im.naturalWidth, im.naturalHeight, null);
    const T = cr.turnT, turning = T < 1 && !dying, sn = turning ? Math.sin(Math.PI * T) : 0, ws = 1 - 0.62 * sn, pz = 0.08 * sn;
    const oy = mv === 'f' ? -g.h / 2 : -g.h;
    let ox, o2, cw, ch;
    if (useA) { cw = g.w / a.aw; ch = g.h / a.ah; ox = -g.w / 2 - a.ax * cw; o2 = oy - a.ay * ch; } else { cw = g.w; ch = g.h; ox = -g.w / 2; o2 = oy; }
    c.save();
    c.globalAlpha = cr.alpha;
    if ((mv === 'g' || mv === 'h' || mv === 'p') && !dying) {
      const sh = Math.max(4, g.w * 0.1);
      c.globalAlpha = cr.alpha * (mv === 'h' ? 0.35 : 0.5);
      c.drawImage(shadowSprite(), cr.x - g.w * 0.4 * ws, g.baseY - sh * 0.5 + 1, g.w * 0.8 * ws, sh);
      if (mv !== 'h' && !def.spirit) {                 // the animal's own outline, thrown across the ground away from the light
        const lean = zone.id === 'coast' ? (cr.x - BW * 0.72) / BW * 1.5 : L[0];
        c.save(); c.globalAlpha = cr.alpha * L[2]; c.translate(cr.x, g.baseY); c.transform(-cr.vf * ws, 0, -lean, L[1], 0, 0);
        c.drawImage(cr.sv, ox, o2, cw, ch); c.restore();
      }
      c.globalAlpha = cr.alpha;
    } else if (mv === 'f' && !dying && !def.spirit) {   // a soft shadow on the ground far below gives a flyer its height
      const gy = yH + Cb * sOf(clamp(cr.d, 0, 1));
      if (gy > g.top + g.h) {
        const hgt = clamp((gy - cr.yy) / 500, 0, 1), w2 = g.w * (0.75 - 0.3 * hgt);
        c.globalAlpha = cr.alpha * (0.42 - 0.24 * hgt); c.drawImage(shadowSprite(), cr.x + L[0] * 40 - w2 / 2, gy - w2 * 0.07, w2, w2 * 0.14); c.globalAlpha = cr.alpha;
      }
    }
    const glow = def.glow || (def.rar === 'x' ? '#ffd76a' : def.rar === 'l' ? '#d9a8ff' : (lens && !camDraw && def.rar === 'r' && st.optic) ? '#55aaff' : null);
    if (glow && !dying) {
      const r = big * 0.66, cy = g.top + g.h * 0.5, pulse = 0.3 + 0.1 * Math.sin(cr.t * 3);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = cr.alpha * pulse;
      c.drawImage(glowSprite(glow), cr.x - r, cy - r, r * 2, r * 2);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = cr.alpha;
      if (!lens && (def.rar === 'x' || def.rar === 'l') && Math.random() < 0.25) mote(g.left + Math.random() * g.w, g.top + Math.random() * g.h, def.rar === 'x' ? '255,215,90' : '230,200,255');
    }
    if (mv === 's') { c.beginPath(); c.rect(cr.x - g.w * 1.5, g.baseY - g.h * 1.4, g.w * 3, g.h * 1.4); c.clip(); }
    else if (dying && cr.drop) { c.beginPath(); c.rect(cr.x - big * 1.5, g.baseY - big * 2.5, big * 3, big * 2.5 + 1); c.clip(); }
    const py = mv === 'f' ? g.top + g.h / 2 : g.top + g.h;
    c.translate(cr.x, py - (dying ? cr.lift * g.w - cr.drop : 0));
    if (def.spirit) c.globalAlpha = cr.alpha * (0.75 + 0.2 * Math.sin(cr.t * 2));
    if (cr.flash > 0) c.filter = 'brightness(2.3)';
    // a turn: the body narrows as it comes round toward the camera, and the far-facing view takes over at the narrowest point
    const b = turning ? clamp((T - 0.44) / 0.12, 0, 1) : 1, base = c.globalAlpha;
    const passes = !turning ? [[cr.vf, 1]] : b <= 0 ? [[-cr.vdir, 1]] : b >= 1 ? [[cr.vdir, 1]] : [[-cr.vdir, b < 0.5 ? 1 : 2 * (1 - b)], [cr.vdir, b < 0.5 ? 2 * b : 1]];
    for (let i = 0; i < passes.length; i++) {
      c.save(); c.globalAlpha = base * passes[i][1];
      c.scale(-passes[i][0] * ws, 1);
      if (cr.rot) c.rotate(cr.rot);
      if (cr.sq !== 1) c.scale(1, cr.sq);
      blit(c, cr.cv, ox, o2, cw, ch, pz, useA ? a.ax : 0, useA ? a.aw : 1);
      if (useA && !pz && cr.xf > 0 && cr.pf !== f) {     // blend out of the last pose
        const p = cr.pf; c.globalAlpha *= cr.xf / 0.2;
        c.drawImage(sheet, (p % a.cols) * a.cw, Math.floor(p / a.cols) * a.ch, a.cw, a.ch, ox, o2, cw, ch);
      }
      c.restore();
    }
    c.restore();
    if (!a && mv === 'g' && !dying) {                 // ground haze around the feet of the few that glide
      c.save(); c.globalAlpha = cr.alpha * 0.85;
      c.drawImage(glowSprite(HAZE[zone.fx] || '#b9b4a8'), cr.x - g.w * 0.66, g.baseY - g.h * 0.16, g.w * 1.32, g.h * 0.3);
      c.restore();
    }
    if (lens && !camDraw && !dying && Game.knows(def.id)) {       // the kill spot, once you have read its page
      const v = spot(cr, g, 1), r = v.r * (1 + 0.07 * Math.sin(st.t * 6)), lw = 2.2 * pr / (zoomF() * k);
      c.save(); c.translate(v.x, v.y); c.globalAlpha = 0.9 * cr.alpha;
      for (let pass = 0; pass < 2; pass++) {
        c.strokeStyle = pass ? 'rgba(255,72,48,0.95)' : 'rgba(0,0,0,0.55)'; c.lineWidth = pass ? lw : lw * 2.6;
        c.beginPath(); c.arc(0, 0, r, 0, 6.3);
        for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2 + Math.PI / 4; c.moveTo(Math.cos(an) * r * 1.0, Math.sin(an) * r * 1.0); c.lineTo(Math.cos(an) * r * 1.45, Math.sin(an) * r * 1.45); }
        c.stroke();
      }
      c.restore();
    }
  }
  function hexA(h, a) {
    if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    const n = parseInt(h.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a.toFixed(3) + ')';
  }

  function drawScene(c, lens, view) {
    const vx = Math.max(0, Math.floor(view.x0)), vy = Math.max(0, Math.floor(view.y0));
    const vw = Math.min(BW, Math.ceil(view.x1)) - vx, vh = Math.min(BH, Math.ceil(view.y1)) - vy;
    if (ok(bgImg) && vw > 0 && vh > 0) {              // the painted distance: sky, hills and far forest never come nearer
      const cr0 = WZ ? WZ.crop : [0, 1], qx = bgImg.naturalWidth / BW * (cr0[1] - cr0[0]), qy = bgImg.naturalHeight / BH;
      c.drawImage(bgImg, cr0[0] * bgImg.naturalWidth + vx * qx, vy * qy, vw * qx, vh * qy, vx, vy, vw, vh);
    } else { c.fillStyle = '#123'; c.fillRect(0, 0, BW, BH); }
    const list = st.cr.slice().sort((p, q) => layer(p) - layer(q));
    // water ripples under swimmers
    for (const p of st.fx) if (p.k === 'rip') {
      const a = 1 - p.t / p.life; c.strokeStyle = 'rgba(255,255,255,' + (a * 0.5).toFixed(3) + ')'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(p.x, p.y, p.r * (0.6 + p.t * 1.4), p.r * 0.16 * (0.6 + p.t * 1.4), 0, 0, 6.3); c.stroke();
    }
    for (const cr of list) if (cr.def.mv === 's') drawCreature(c, cr, lens, view);
    const props = drawGround(c, lens, view) ? visibleProps() : [];
    let pi = 0;                                       // game and scenery together, far to near, so a trunk hides what walks behind it
    for (const cr of list) {
      if (cr.def.mv === 's') continue;
      const ld = layer(cr);
      while (pi < props.length && props[pi].d <= ld) drawProp(c, props[pi++], view);
      const fa = cr.state === 'dying' ? 1 : farA(cr); if (fa <= 0) continue;
      const a0 = cr.alpha; cr.alpha = a0 * fa; drawCreature(c, cr, lens, view); cr.alpha = a0;
    }
    while (pi < props.length) drawProp(c, props[pi++], view);
    if (st.glint && !st.glint.got) {
      const gl = st.glint, s = 0.6 + 0.4 * Math.sin(gl.t * 6), r = 26 * s + 10;
      c.save(); c.translate(gl.x, glY(gl)); c.globalCompositeOperation = 'lighter';
      const gr = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.6); gr.addColorStop(0, 'rgba(190,235,255,0.9)'); gr.addColorStop(1, 'rgba(190,235,255,0)');
      c.fillStyle = gr; c.fillRect(-r * 2, -r * 2, r * 4, r * 4);
      c.rotate(gl.t * 0.8); c.fillStyle = 'rgba(255,255,255,0.95)';
      for (let i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, -3); c.lineTo(r, 0); c.lineTo(0, 3); c.fill(); }
      c.restore();
    }
    // particles
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of st.fx) if (p.k === 'mote') {
      const a = 1 - p.t / p.life; c.fillStyle = 'rgba(' + p.col + ',' + a.toFixed(3) + ')';
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.3); c.fill();
    }
    c.restore();
    for (const p of st.fx) {
      if (p.k === 'puff') {
        const a = 1 - p.t / p.life; c.fillStyle = 'rgba(' + p.col + ',' + (a * 0.8).toFixed(3) + ')';
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 + p.t * 2), 0, 6.3); c.fill();
      } else if (p.k === 'haze') {
        const a = Math.sin(Math.PI * p.t / p.life), r = p.r * (1 + p.t * 1.3);
        c.globalAlpha = a * 0.5; c.drawImage(glowSprite(p.col), p.x - r, p.y - r, r * 2, r * 2); c.globalAlpha = 1;
      } else if (p.k === 'ring') {
        const q = p.t / p.life;
        c.strokeStyle = 'rgba(255,225,150,' + (1 - q).toFixed(3) + ')'; c.lineWidth = 3 * (1 - q) + 0.5;
        c.beginPath(); c.arc(p.x, p.y, p.r * (1 + q * 7), 0, 6.3); c.stroke();
      } else if (p.k === 'boom') {
        const q = p.t / p.life, r = p.r * (0.35 + 0.65 * Math.sqrt(q)), gr = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        gr.addColorStop(0, 'rgba(255,250,215,' + (1 - q).toFixed(3) + ')'); gr.addColorStop(0.38, 'rgba(255,165,45,' + (0.9 * (1 - q)).toFixed(3) + ')'); gr.addColorStop(1, 'rgba(190,40,0,0)');
        c.fillStyle = gr; c.beginPath(); c.arc(p.x, p.y, r, 0, 6.3); c.fill();
      } else if (p.k === 'zap') {
        const a = 1 - p.t / p.life;
        c.save(); c.strokeStyle = 'rgba(255,248,170,' + a.toFixed(3) + ')'; c.lineWidth = 3.2; c.shadowColor = '#ffe94a'; c.shadowBlur = 14; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(p.x, p.y);
        for (let i = 1; i < 9; i++) { const f = i / 9; c.lineTo(p.x + (p.x2 - p.x) * f + rnd(-20, 20), p.y + (p.y2 - p.y) * f + rnd(-20, 20)); }
        c.lineTo(p.x2, p.y2); c.stroke(); c.restore();
      }
    }
    drawWeather(c, view, lens);
    if (st.light > 0) { c.fillStyle = 'rgba(235,240,255,' + (st.light * 0.22).toFixed(3) + ')'; c.fillRect(0, 0, BW, BH); }
    if (!lens) {
      c.textAlign = 'center';
      for (const f of st.fl) {
        const a = clamp((f.life - f.t) / 0.5, 0, 1), sz = f.size / k * pr * 0.8;
        c.font = '700 ' + sz + 'px "Palatino Linotype","Book Antiqua",Georgia,serif';
        c.lineWidth = sz * 0.16; c.strokeStyle = 'rgba(0,0,0,' + (a * 0.85).toFixed(3) + ')'; c.strokeText(f.txt, f.x, f.y);
        c.globalAlpha = a; c.fillStyle = f.col; c.fillText(f.txt, f.x, f.y); c.globalAlpha = 1;
      }
    }
  }

  function draw() {
    const c = cx; if (!c) return;
    let shx = 0, shy = 0;
    if (st.shake > 0) { shx = rnd(-1, 1) * st.shake * 0.4 * pr; shy = rnd(-1, 1) * st.shake * 0.4 * pr; }
    let tx = -camX * k + shx, ty = -camY * k + shy, kz = 1, kce = 0;
    const kc = st.kc;
    if (kc) {                                          // kill-cam: push in on the shot
      kce = Math.pow(Math.sin(Math.PI * Math.min(1, kc.t / kc.d)), 0.6); kz = 1 + 0.6 * kce;
      const px = (kc.x - camX) * k, py = (kc.y - camY) * k;
      tx = px + kz * (tx - px) + (W / 2 - px) * 0.35 * kce; ty = py + kz * (ty - py) + (Hh / 2 - py) * 0.35 * kce;
    }
    c.setTransform(k * kz, 0, 0, k * kz, tx, ty);
    drawScene(c, false, { x0: -tx / (k * kz) - 30, y0: -ty / (k * kz) - 30, x1: (W - tx) / (k * kz) + 30, y1: (Hh - ty) / (k * kz) + 30 });
    c.setTransform(1, 0, 0, 1, 0, 0);
    // vignette
    if (!vig) {
      vig = document.createElement('canvas'); vig.width = Math.ceil(W / 4); vig.height = Math.ceil(Hh / 4);
      const v = vig.getContext('2d'), g = v.createRadialGradient(vig.width / 2, vig.height / 2, vig.height * 0.35, vig.width / 2, vig.height / 2, vig.width * 0.72);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.62)'); v.fillStyle = g; v.fillRect(0, 0, vig.width, vig.height);
    }
    c.drawImage(vig, 0, 0, W, Hh);
    // edge arrows for notable creatures out of view
    for (const cr of st.cr) {
      const r = cr.def.rar; if (r === 'g' || r === 'u' || cr.state === 'dying') continue;
      const sx = (cr.x - camX) * k; if (sx > 0 && sx < W) continue;
      const left = sx <= 0, y = Hh * 0.5, x = left ? 26 * pr : W - 26 * pr, a = 0.6 + 0.4 * Math.sin(st.t * 6);
      c.save(); c.translate(x, y); if (!left) c.scale(-1, 1); c.globalAlpha = a; c.fillStyle = D.RAR[r].color;
      c.beginPath(); c.moveTo(-14 * pr, 0); c.lineTo(8 * pr, -16 * pr); c.lineTo(8 * pr, 16 * pr); c.fill(); c.restore();
    }
    for (const cr of st.cr) {
      if (cr.state !== 'charge') continue;
      const g = geom(cr), x = (cr.x - camX) * k, y = Math.max(70 * pr, (g.top - camY) * k - 26 * pr), s2 = (1 + 0.15 * Math.sin(st.t * 12)) * pr;
      c.save(); c.translate(x, y); c.scale(s2, s2);
      c.fillStyle = 'rgba(225,45,25,0.95)'; c.strokeStyle = '#fff'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -20); c.lineTo(19, 14); c.lineTo(-19, 14); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(-2.2, -8, 4.4, 12); c.fillRect(-2.2, 7, 4.4, 4.4);
      c.restore();
    }
    if (WZ) {                                          // how much noise you are making
      const nx = 24 * pr, ny = Hh - 102 * pr, nw = 132 * pr, lv = clamp(P.noise / 2.2, 0, 1);
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(nx, ny, nw, 5 * pr);
      c.fillStyle = lv > 0.6 ? '#e2553a' : lv > 0.3 ? '#e0b24a' : '#8fc27a'; c.fillRect(nx, ny, nw * lv, 5 * pr);
      c.font = '700 ' + 10.5 * pr + 'px Georgia,serif'; c.textAlign = 'left'; c.fillStyle = 'rgba(255,255,255,0.8)'; c.shadowColor = '#000'; c.shadowBlur = 3;
      c.fillText(P.run ? 'RUNNING  ·  LOUD' : lv > 0.3 ? 'WALKING' : lv > 0.05 ? 'SNEAKING  ·  QUIET' : 'STILL  ·  SILENT', nx, ny - 6 * pr); c.shadowBlur = 0;
    }
    const a = aimPt();
    if (kc) {
      const bh = Hh * 0.085 * kce; c.fillStyle = '#000'; c.fillRect(0, 0, W, bh); c.fillRect(0, Hh - bh, W, bh);
    } else if (st.cam) {
      drawCamera(c);
    } else if (st.scoped) {
      const R = Math.min(W, Hh) * 0.27, Z = zoomF(), lx = st.sx, ly = st.sy;
      c.fillStyle = 'rgba(0,0,0,0.42)'; c.fillRect(0, 0, W, Hh);
      c.save();
      c.beginPath(); c.arc(lx, ly, R, 0, 6.3); c.clip();
      c.translate(lx, ly); c.scale(Z, Z); c.translate(-a.x, -a.y);
      c.transform(k, 0, 0, k, -camX * k, -camY * k);
      const lcx = a.x / k + camX, lcy = a.y / k + camY, lr = R / (Z * k) + 4;
      lensZ = Z;
      drawScene(c, true, { x0: lcx - lr, y0: lcy - lr, x1: lcx + lr, y1: lcy + lr });
      c.restore();
      // lens dressing
      c.save(); c.translate(lx, ly);
      const lg = c.createRadialGradient(0, 0, R * 0.62, 0, 0, R);
      lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(0.86, 'rgba(0,0,0,0.38)'); lg.addColorStop(1, 'rgba(0,0,0,0.96)');
      c.fillStyle = lg; c.beginPath(); c.arc(0, 0, R, 0, 6.3); c.fill();
      c.lineWidth = R * 0.085; c.strokeStyle = '#0a0a0a'; c.beginPath(); c.arc(0, 0, R * 1.02, 0, 6.3); c.stroke();
      c.lineWidth = 2 * pr; c.strokeStyle = 'rgba(190,170,120,0.55)'; c.beginPath(); c.arc(0, 0, R * 1.065, 0, 6.3); c.stroke();
      const arc = st.w.arcane;
      c.strokeStyle = arc ? 'rgba(120,220,255,0.95)' : 'rgba(10,10,10,0.92)'; c.lineWidth = 1.6 * pr;
      c.beginPath();
      c.moveTo(-R, 0); c.lineTo(-R * 0.08, 0); c.moveTo(R * 0.08, 0); c.lineTo(R, 0);
      c.moveTo(0, -R); c.lineTo(0, -R * 0.08); c.moveTo(0, R * 0.08); c.lineTo(0, R);
      c.stroke();
      c.lineWidth = 4 * pr; c.beginPath();
      c.moveTo(-R, 0); c.lineTo(-R * 0.45, 0); c.moveTo(R * 0.45, 0); c.lineTo(R, 0); c.moveTo(0, R * 0.45); c.lineTo(0, R); c.stroke();
      c.lineWidth = 1.2 * pr;
      for (let i = 1; i <= 3; i++) { c.beginPath(); c.moveTo(-5 * pr, R * 0.1 * i); c.lineTo(5 * pr, R * 0.1 * i); c.stroke(); c.beginPath(); c.moveTo(R * 0.1 * i, -4 * pr); c.lineTo(R * 0.1 * i, 4 * pr); c.moveTo(-R * 0.1 * i, -4 * pr); c.lineTo(-R * 0.1 * i, 4 * pr); c.stroke(); }
      c.fillStyle = arc ? 'rgba(120,220,255,0.95)' : 'rgba(220,30,30,0.95)'; c.beginPath(); c.arc(0, 0, 2.2 * pr, 0, 6.3); c.fill();
      c.restore();
    } else {
      c.save(); c.translate(a.x, a.y); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2 * pr; c.shadowColor = '#000'; c.shadowBlur = 4;
      const q = 7 * pr, w2 = 18 * pr; c.beginPath();
      c.moveTo(-w2, 0); c.lineTo(-q, 0); c.moveTo(q, 0); c.lineTo(w2, 0); c.moveTo(0, -w2); c.lineTo(0, -q); c.moveTo(0, q); c.lineTo(0, w2); c.stroke();
      c.fillStyle = 'rgba(255,80,60,0.9)'; c.beginPath(); c.arc(0, 0, 1.8 * pr, 0, 6.3); c.fill(); c.restore();
    }
    if (st.flashT > 0) { c.fillStyle = 'rgba(255,240,210,' + (st.flashT / 0.07 * 0.16).toFixed(3) + ')'; c.fillRect(0, 0, W, Hh); }
    drawPolaroid(c);
    if (st.hurtT > 0) {
      const g = c.createRadialGradient(W / 2, Hh / 2, Hh * 0.2, W / 2, Hh / 2, W * 0.7);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, 'rgba(160,0,0,' + (st.hurtT * 0.75).toFixed(3) + ')'); c.fillStyle = g; c.fillRect(0, 0, W, Hh);
    }
    if (st.over) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(0, 0, W, Hh); }
    // position the DOM helpers that follow the scope
    const tag = $('h-tag'), br = $('h-breath'), R2 = (st.cam ? camBox().h / 2 : Math.min(W, Hh) * 0.27) / pr;
    const above = st.sy / pr - R2 - 84 > 56;
    tag.style.left = st.sx / pr + 'px'; tag.style.top = (above ? st.sy / pr - R2 - 84 : st.sy / pr + R2 + 22) + 'px';
    br.style.left = st.sx / pr + 'px'; br.style.top = (st.sy / pr - R2 - 16) + 'px';
  }

  /* ------------------------------------------------------------ the camera */
  const camBox = () => { const w = Math.min(W * 0.46, Hh * 0.62 * 1.5); return { w, h: w / 1.5 }; };
  function camView() {                              // the piece of the land the viewfinder shows
    const a = aimPt(), b = camBox(), hw = b.w / 2 / (st.cz * k), hh = b.h / 2 / (st.cz * k);
    const x = clamp(a.x / k + camX, hw, BW - hw), y = clamp(a.y / k + camY, hh, BH - hh);
    return { x0: x - hw, y0: y - hh, x1: x + hw, y1: y + hh };
  }
  function assess(v) {                              // what the frame holds, and how good a picture it would make
    const fa = (v.x1 - v.x0) * (v.y1 - v.y0), mx = (v.x0 + v.x1) / 2, my = (v.y0 + v.y1) / 2; let best = null;
    for (const c of st.cr) {
      if (c.state === 'dying' || c.dead) continue;
      const g = geom(c), w = g.w * turnW(c), l = c.x - w / 2, t = g.top, b = c.def.mv === 's' ? Math.min(t + g.h, g.baseY) : t + g.h;
      if (b - t < 2 || w < 2) continue;
      const ix = Math.min(l + w, v.x1) - Math.max(l, v.x0), iy = Math.min(b, v.y1) - Math.max(t, v.y0);
      if (ix <= 0 || iy <= 0) continue;
      let body = 0, inb = 0, seen = 0; const ld = layer(c);
      for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
        const x = l + w * (i + 0.5) / 8, y = t + (b - t) * (j + 0.5) / 6;
        if (!hitTest(c, x, y)) continue;
        body++;
        if (x < v.x0 || x > v.x1 || y < v.y0 || y > v.y1) continue;
        inb++;
        const blk = propAt(x, y); if (!blk || blk.d <= ld) seen++;      // scenery nearer than the animal hides it
      }
      if (!body || !inb) continue;
      const inF = inb / body, vis = seen / inb, far = farA(c), area = ix * iy / fa;
      const off = Math.hypot((l + w / 2 - mx) / (v.x1 - v.x0), ((t + b) / 2 - my) / (v.y1 - v.y0));
      let q = 100 * (0.6 * Math.min(1, Math.pow(area / 0.2, 0.6)) + 0.12 * clamp(1 - off * 2.2, 0, 1) + 0.16 * vis + 0.12 * inF) * (0.5 + 0.5 * far);
      if (inF < 0.6) q *= 0.75;
      q *= 1 - 0.3 * clamp(P.amp, 0, 1);            // a walking photographer blurs the plate
      const tag = c.state === 'charge' ? 'Charging' : c.state === 'flee' || c.state === 'retreat' ? 'In flight' : c.def.mv === 'f' ? 'On the wing' : c.state === 'idle' ? 'At rest' : 'Undisturbed';
      if (tag === 'Charging') q += 12; else if (tag === 'In flight') q -= 4; else q += 5;
      const pres = area * inF * vis * far * (1 + 'gurlx'.indexOf(c.def.rar) * 0.7);
      const why = far <= 0.3 ? 'Lost in the haze: get closer' : area < 0.012 ? 'Too small in the frame: get closer or zoom in' : vis < 0.5 ? 'Hidden behind cover: wait for a clear view' : 'Only part of it is in frame: zoom out';
      if (!best || pres > best.pres) best = { c, q: clamp(Math.round(q), 1, 100), pres, tag, why, ok: inF * vis >= 0.3 && area >= 0.012 && far > 0.3 };
    }
    return best;
  }
  /* a plate holds no pixels, only what is needed to print the view again, so photographs survive in the save and work when the game is run from a file */
  const PKEYS = ['id', 'x', 'd', 'yy', 't', 'fi', 'pf', 'xf', 'turnT', 'vf', 'vdir', 'state', 'alpha', 'sizeF', 'grow', 'rise', 'rot', 'sq', 'lift', 'drop'];
  function plate(v) {
    const r3 = n => Math.round(n * 1000) / 1000, cr = [], wx = [];
    for (const c of st.cr) {
      const g = geom(c), big = Math.max(g.w, g.h) * 1.3;
      if (g.left - big > v.x1 || g.left + g.w + big < v.x0 || g.top - big > v.y1 || g.top + g.h + big < v.y0) continue;
      const o = {};
      for (const key of PKEYS) { const val = c[key]; if (typeof val === 'number') { if (isFinite(val)) o[key] = r3(val); } else if (val != null) o[key] = val; }
      cr.push(o);
    }
    for (const p of st.wx) if (wx.length < 48 && p.x > v.x0 - 30 && p.x < v.x1 + 30 && p.y > v.y0 - 30 && p.y < v.y1 + 30)
      wx.push({ x: Math.round(p.x), y: Math.round(p.y), ph: Math.round(p.ph * 100) / 100, s: Math.round(p.s * 100) / 100 });
    return { z: zone.id, seed: P.seed, px: r3(P.x), pz: r3(P.z), cb: r3(Cb), t: r3(st.t), v: [r3(v.x0), r3(v.y0), r3(v.x1), r3(v.y1)], cr, wx };
  }
  const photoG = {}, photoP = {};
  function paintPhoto(cvs, rec) {                    // print a plate onto a canvas; its pictures must already be loaded
    const z = D.ZONES.find(q => q.id === rec.z); if (!z) return false;
    const keep = [zone, bgImg, WZ, Cg, Cb, yH, st, cells, plist, plistKey, gtex, pimg, pimgZone, lensZ, camDraw, P.x, P.z, P.seed, patCx];
    const c = cvs.getContext('2d'), w = cvs.width, h = cvs.height;
    c.save();
    try {
      zone = z; bgImg = img('assets/bg/' + z.id + '.jpg');
      Cg = (z.yNear - z.yFar) * BH / (1 - z.sFar); yH = z.yNear * BH - Cg; Cb = rec.cb || Cg;
      WZ = (window.PROPS && window.PROPS.zones[z.id]) || null;
      if (WZ) for (const L of [WZ.trees, WZ.under]) if (L && !L.tot) L.tot = L.kinds.reduce((a, q) => a + q[1], 0);
      P.x = rec.px; P.z = rec.pz; P.seed = rec.seed;
      cells = [new Map(), new Map()]; plist = null; plistKey = '';
      gtex = photoG[z.id] || (photoG[z.id] = {}); pimg = photoP[z.id] || (photoP[z.id] = {}); pimgZone = z.id;
      st = { t: rec.t, fx: [], fl: [], wx: rec.wx || [], glint: null, light: 0, optic: false,
        cr: rec.cr.filter(o => D.C[o.id]).map(o => Object.assign({ alpha: 1, sq: 1, rot: 0, lift: 0, drop: 0, grow: 1, rise: 1, sizeF: 1, turnT: 1, xf: 0, t: 0, vf: 1, vdir: 1 }, o, { def: D.C[o.id], an: AN(o.id) })) };
      const v = { x0: rec.v[0], y0: rec.v[1], x1: rec.v[2], y1: rec.v[3] }, sc = w / (v.x1 - v.x0);
      patCx = c; lensZ = sc / (k || 1); camDraw = true;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = '#1c1a17'; c.fillRect(0, 0, w, h);
      c.setTransform(sc, 0, 0, sc, -v.x0 * sc, -v.y0 * sc);
      drawScene(c, true, v);
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none';
      const vg = c.createRadialGradient(w / 2, h / 2, h * 0.45, w / 2, h / 2, w * 0.72);
      vg.addColorStop(0, 'rgba(20,10,0,0)'); vg.addColorStop(1, 'rgba(20,10,0,0.42)'); c.fillStyle = vg; c.fillRect(0, 0, w, h);
      c.fillStyle = 'rgba(255,214,150,0.07)'; c.fillRect(0, 0, w, h);    // a little warmth, like a print
    } finally {
      [zone, bgImg, WZ, Cg, Cb, yH, st, cells, plist, plistKey, gtex, pimg, pimgZone, lensZ, camDraw, P.x, P.z, P.seed, patCx] = keep;
      c.restore();
    }
    return true;
  }
  const pcache = new Map(), pq = []; let pqOn = false;
  function pump() {
    const t0 = performance.now();
    while (pq.length && performance.now() - t0 < 14) {
      const j = pq.shift(); if (!j.cvs.isConnected) continue;          // its page has gone
      try {
        if (!paintPhoto(j.cvs, j.rec)) continue;
        const cp = document.createElement('canvas'); cp.width = j.cvs.width; cp.height = j.cvs.height; cp.getContext('2d').drawImage(j.cvs, 0, 0);
        pcache.set(j.key, cp); if (pcache.size > 220) pcache.delete(pcache.keys().next().value);
      } catch (e) { /* leave the frame dark */ }
    }
    if (pq.length) setTimeout(pump, 0); else pqOn = false;
  }
  Hunt.photo = function (cvs, rec) {                 // print a stored photograph as soon as its pictures have loaded
    if (!cvs || !rec || !rec.cr) return;
    const key = rec.z + rec.seed + ':' + rec.t + ':' + rec.v.join(',') + ':' + cvs.width, hit = pcache.get(key);
    if (hit) { cvs.getContext('2d').drawImage(hit, 0, 0); return; }
    const wz = window.PROPS && window.PROPS.zones[rec.z];
    const ims = ['assets/bg/' + rec.z + '.jpg'].concat(wz ? ['assets/g/' + rec.z + '.jpg'].concat(wz.all.map(q => 'assets/p/' + q + '.webp')) : [])
      .concat(rec.cr.map(o => (AN(o.id) ? 'assets/a/' : 'assets/c/') + o.id + '.webp')).map(img);
    let left = ims.length, done = false;
    const go = () => { if (done) return; done = true; pq.push({ cvs, rec, key }); if (!pqOn) { pqOn = true; setTimeout(pump, 0); } };
    const one = () => { if (--left <= 0) go(); };
    ims.forEach(i => { if (i.complete) one(); else { i.addEventListener('load', one, { once: true }); i.addEventListener('error', one, { once: true }); } });
    setTimeout(go, 15000);
  };
  const starTxt = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  function snap() {
    if (!st || st.over || st.kc || st.camCd > 0) return;
    if (st.film <= 0) { Snd.play('click', { vol: 0.5 }); tip('Out of film. You carry eight exposures a hunt.', 3); return; }
    st.film--; st.camCd = 0.65; st.shutT = 0.2; Snd.shutter();
    const v = camView(), A = assess(v), rec = plate(v);
    const pc = document.createElement('canvas'); pc.width = 420; pc.height = 280;
    try { paintPhoto(pc, rec); } catch (e) { /* the print here is only a preview */ }
    if (!A || !A.ok) {
      st.pol = { cv: pc, t: 0, title: A ? 'No clear subject' : 'Nothing in frame', sub: A ? A.why : 'One exposure wasted' };
      return;
    }
    const c = A.c, def = c.def, R = D.RAR[def.rar], stars = A.q >= 85 ? 3 : A.q >= 62 ? 2 : 1;
    const out = Game.recordPhoto(def.id, { q: A.q, s: stars, tag: A.tag, z: zone.id, r: rec });
    c.photo = Math.max(c.photo || 0, A.q);
    st.pics.push({ id: def.id, q: A.q, s: stars, tag: A.tag, gold: out.gold, ren: out.ren, first: out.first, better: out.better, r: rec });
    st.gold += out.gold; st.ren += out.ren; hudBag();
    st.pol = { cv: pc, t: 0, title: def.name, sub: starTxt(stars) + '  ·  ' + (out.first ? 'New for the album' : out.better ? 'Better than the one on file' : 'Already on file') +
      (out.gold ? '  ·  +' + out.gold.toLocaleString() + 'g' : '') };
    const g = geom(c);
    if (out.gold) { floatTxt(c.x, g.top - 10, '+' + out.gold.toLocaleString() + ' gold', '#ffe07a', 24); Snd.play('coin', { vol: 0.45, delay: 0.25 }); }
    if (out.ren) floatTxt(c.x, g.top - 40, '+' + out.ren.toLocaleString() + ' renown', R.color, 22);
    if (out.first || out.better) {
      const el = document.createElement('div'); el.className = 'fd'; el.style.borderColor = R.color;
      el.innerHTML = '<img src="assets/c/' + def.id + '.webp"><span><b style="color:' + R.color + '">' + def.name + '</b><br><em class="ph">PHOTO</em> ' + starTxt(stars) +
        (out.gold ? ' +' + out.gold.toLocaleString() + 'g' : '') + '</span>';
      const f = $('h-feed'); f.prepend(el); while (f.children.length > 5) f.removeChild(f.lastChild);
      setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 6800);
    }
    if (out.first && def.rar === 'x') {
      Snd.play('fanfare_rare', { vol: 0.9 });
      banner('x', 'ONE OF A KIND, ON FILM', def.name + '  ·  the photograph will hang in your Hall of Legends', 4.5);
    } else if (out.first && def.rar === 'l') {
      Snd.play('fanfare_rare', { vol: 0.6, rate: 1.12 });
      banner('l', 'A LEGEND ON FILM', def.name + '  ·  added to your photo album', 3.4);
    }
    tip('On film. Take this one now and the trophy counts as documented: +25% gold.', 5, 'doc');
    const wn = st.want && st.want[def.id];
    if (wn && !wn.ready && Game.S.photos[def.id].s >= wn.need) {
      wn.ready = true; Snd.play('page', { vol: 0.8, delay: 0.3 });
      floatTxt(c.x, g.top - 72, 'WANTED POSTER FILLED', '#ffd24a', 26);
      tip('Wanted poster filled. Take this photograph back to ' + wn.name + ' on the World Map for ' + (wn.gold + (Game.S.photos[def.id].s >= 3 ? wn.bonus : 0)).toLocaleString() + ' gold.', 7);
    } else if (wn && !wn.ready) tip('The poster at ' + wn.name + ' wants a clearer print: ' + starTxt(wn.need) + ' or better. Get closer and fill the frame.', 6);
  }
  function drawCamera(c) {
    const b = camBox(), v = camView();
    const lx = clamp(st.sx, b.w / 2 + 12 * pr, W - b.w / 2 - 12 * pr), ly = clamp(st.sy, b.h / 2 + 16 * pr, Hh - b.h / 2 - 16 * pr);
    const x0 = lx - b.w / 2, y0 = ly - b.h / 2, sc = b.w / (v.x1 - v.x0);
    c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(0, 0, W, Hh);
    c.save(); c.beginPath(); c.rect(x0, y0, b.w, b.h); c.clip();
    c.fillStyle = '#111'; c.fillRect(x0, y0, b.w, b.h);
    c.translate(x0, y0); c.scale(sc, sc); c.translate(-v.x0, -v.y0);
    lensZ = sc / k; camDraw = true;
    try { drawScene(c, true, v); } finally { camDraw = false; }
    c.restore();
    if (st.shutT > 0) { c.fillStyle = 'rgba(255,255,255,' + (st.shutT / 0.2 * 0.9).toFixed(3) + ')'; c.fillRect(x0, y0, b.w, b.h); }
    c.save(); c.translate(x0, y0);
    c.strokeStyle = '#0b0b0b'; c.lineWidth = 10 * pr; c.strokeRect(-5 * pr, -5 * pr, b.w + 10 * pr, b.h + 10 * pr);
    c.strokeStyle = 'rgba(190,170,120,0.6)'; c.lineWidth = 1.5 * pr; c.strokeRect(-10.5 * pr, -10.5 * pr, b.w + 21 * pr, b.h + 21 * pr);
    const A = st.camA, good = !!(A && A.ok && st.film), col = good ? (A.q >= 85 ? '#8fe07a' : A.q >= 62 ? '#ffd24a' : '#ffffff') : 'rgba(255,255,255,0.75)';
    c.strokeStyle = col; c.lineWidth = 2 * pr; c.shadowColor = '#000'; c.shadowBlur = 3;
    const m = 14 * pr, L = 26 * pr; c.beginPath();
    for (const q of [[m, m, 1, 1], [b.w - m, m, -1, 1], [m, b.h - m, 1, -1], [b.w - m, b.h - m, -1, -1]]) { c.moveTo(q[0] + q[2] * L, q[1]); c.lineTo(q[0], q[1]); c.lineTo(q[0], q[1] + q[3] * L); }
    c.moveTo(b.w / 2 - 9 * pr, b.h / 2); c.lineTo(b.w / 2 + 9 * pr, b.h / 2); c.moveTo(b.w / 2, b.h / 2 - 9 * pr); c.lineTo(b.w / 2, b.h / 2 + 9 * pr);
    c.stroke();
    c.font = '700 ' + 12 * pr + 'px Georgia,serif'; c.fillStyle = '#fff'; c.textBaseline = 'alphabetic';
    c.textAlign = 'left'; c.fillText(st.cz.toFixed(1) + '×', m + 5 * pr, m + 17 * pr);
    c.textAlign = 'right'; c.fillStyle = st.film ? '#fff' : '#ff6a50'; c.fillText('FILM ' + st.film + ' / 8', b.w - m - 5 * pr, m + 17 * pr);
    c.textAlign = 'center'; c.font = '700 ' + 14.5 * pr + 'px "Palatino Linotype","Book Antiqua",Georgia,serif';
    let msg, mc = '#fff';
    if (!st.film) { msg = 'Out of film'; mc = '#ff6a50'; }
    else if (!A) msg = 'Nothing in frame';
    else if (!A.ok) msg = A.why;
    else {
      const d = A.c.def, on = Game.S.photos[d.id];
      const sN = A.q >= 85 ? 3 : A.q >= 62 ? 2 : 1, wn = st.want && st.want[d.id], open = wn && !(on && on.s >= wn.need);
      msg = (Game.knows(d.id) || on || wn ? d.name : 'Unknown species') + '  ·  ' + starTxt(sN) + '  ·  ' +
        (open ? (sN >= wn.need ? 'WANTED: this print will do' : 'WANTED: needs ' + starTxt(wn.need) + ', get closer') : !on ? 'new for the album' : A.q > on.q ? 'better than the one on file' : 'already on file');
      mc = open ? '#ffd24a' : col;
    }
    c.shadowBlur = 0; const sg = c.createLinearGradient(0, b.h - 62 * pr, 0, b.h);          // the information strip along the bottom of the finder
    sg.addColorStop(0, 'rgba(0,0,0,0)'); sg.addColorStop(0.45, 'rgba(0,0,0,0.62)'); sg.addColorStop(1, 'rgba(0,0,0,0.8)'); c.fillStyle = sg; c.fillRect(0, b.h - 62 * pr, b.w, 62 * pr);
    c.fillStyle = mc; c.fillText(msg, b.w / 2, b.h - 26 * pr, b.w - 90 * pr);
    c.font = 11.5 * pr + 'px Georgia,serif'; c.fillStyle = 'rgba(255,255,255,0.7)';
    c.fillText('Click: shutter   ·   Wheel: zoom   ·   Shift: steady   ·   V: put the camera away', b.w / 2, b.h - 9 * pr, b.w - 90 * pr);
    c.restore();
  }
  function drawPolaroid(c) {                         // the print that slides in after the shutter
    const p = st.pol; if (!p) return;
    const e = 1 - Math.pow(1 - clamp(p.t / 0.28, 0, 1), 3), out = clamp((3.6 - p.t) / 0.4, 0, 1);
    const w = 250 * pr, h = w / 1.5, pad = 9 * pr, fw = w + pad * 2, x = -fw + (fw + 24 * pr) * e, y = Hh * 0.24;
    c.save(); c.globalAlpha = out; c.translate(x, y); c.rotate(-0.03);
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 16 * pr; c.fillStyle = '#efe9da'; c.fillRect(0, 0, fw, h + pad * 2 + 46 * pr); c.shadowBlur = 0; c.shadowColor = 'transparent';
    c.drawImage(p.cv, pad, pad, w, h);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillStyle = '#2a2018'; c.font = '700 ' + 14 * pr + 'px "Palatino Linotype","Book Antiqua",Georgia,serif'; c.fillText(p.title, pad + w / 2, pad + h + 20 * pr, w);
    c.fillStyle = '#5a4a36'; c.font = 11.5 * pr + 'px Georgia,serif'; c.fillText(p.sub, pad + w / 2, pad + h + 38 * pr, w);
    c.restore();
  }

  /* ------------------------------------------------------------ input */
  function setScope(on) { if (!st || st.over) return; st.scoped = on; if (on) st.cam = false; document.body.classList.toggle('scoped', st.scoped || st.cam); }
  function setCam(on) {
    if (!st || st.over) return; st.cam = on; if (on) { st.scoped = false; st.camAT = 0; }
    document.body.classList.toggle('scoped', st.scoped || st.cam);
    if (on) tip('Camera up. Frame the creature, zoom with the wheel, click for the shutter. Closer, centred and unhidden makes a better print.', 6, 'cam');
  }
  function switchWeapon(i) {
    const w0 = D.WEAPONS[i]; if (!w0 || !st || st.over || w0.id === st.w.id) return;
    if (!Game.ownsWeapon(w0.id)) { tip('You do not own the ' + w0.name + ' yet — buy it in the Armory, then raise it in the Workshop.', 3); return; }
    const w = Game.wstats(w0.id);
    st.w = w; Game.S.weapon = w.id; Game.save(); st.ammo = w.mag; st.reloadT = 0.6; st.cycT = 0; st.tagId = null; Snd.play('reload', { vol: 0.6, rate: 1.4 });
    hudWeapon(); hudAmmo();
  }
  Hunt.pause = function (p) {
    if (!st || st.over) return; st.paused = p; $('h-pause').classList.toggle('hidden', !p); if (p) { setScope(false); setCam(false); } lastT = performance.now();
  };
  Hunt.leave = function () { if (!st) return; st.paused = false; $('h-pause').classList.add('hidden'); finish(); };

  window.addEventListener('resize', () => { if (Hunt.active) resize(); });
  window.addEventListener('mousemove', e => { if (!Hunt.active || !st) return; st.mx = e.clientX * pr; st.my = e.clientY * pr; });
  window.addEventListener('mousedown', e => {
    if (!Hunt.active || !st || st.paused) return;
    if (e.target.closest && e.target.closest('#h-pause')) return;
    Snd.init();
    if (e.button === 0) { if (st.cam) snap(); else { st.trig = true; fire(); } } else if (e.button === 2) setScope(!st.scoped);
    e.preventDefault();
  });
  window.addEventListener('mouseup', e => { if (st && e.button === 0) st.trig = false; });
  window.addEventListener('wheel', e => { if (!Hunt.active || !st || st.paused) return; if (st.cam) st.cz = clamp(st.cz * (e.deltaY < 0 ? 1.12 : 1 / 1.12), 1.2, 5); else st.zf = clamp(st.zf - Math.sign(e.deltaY) * 0.08, 0.55, 1); }, { passive: true });
  window.addEventListener('contextmenu', e => { if (Hunt.active) e.preventDefault(); });
  window.addEventListener('keydown', e => {
    const key = e.key.toLowerCase(); keys[key] = true;
    if (!Hunt.active || !st) return;
    if (key === ' ') { setScope(!st.scoped); e.preventDefault(); }
    else if (key === 'r') startReload();
    else if (key === 'q') useCall();
    else if (key === 'v') { if (!st.paused) setCam(!st.cam); }
    else if (key === 'escape') Hunt.pause(!st.paused);
    else if (key >= '1' && key <= '6') switchWeapon(+key - 1);
    else if (key === 'shift' || key === 'tab') e.preventDefault();
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
  window.addEventListener('blur', () => { for (const q in keys) keys[q] = false; if (st) st.trig = false; });
  Hunt._dbg = () => ({ st, zone, snap, assess, camView, plate, paintPhoto, setCam, setScope, geom, spawn, kill, draw, fire, spot, hitTest, applyHit, tick: dt => { update(dt, dt); draw(); }, camX: () => camX, camY: () => camY, k: () => k,
    P, keys, shiftWorld, visibleProps, propAt, propBox, layer, world: () => ({ Cg, Cb, yH, WZ }), move: (dx, dz) => { shiftWorld(dx, dz); P.x += dx; P.z += dz; } });
})();

/* LEGENDS OF THE HUNT — sound */
(function () {
  'use strict';
  const Snd = (window.Snd = { ready: false, muted: false, vol: { sfx: 0.9, amb: 0.55, mus: 0.42 } });
  let ctx = null, master = null;
  const buf = {};
  const loops = {};           // kind -> {el, name, target, v}
  let hb = null;

  function b64ToBuf(b64) {
    const bin = atob(b64); const len = bin.length; const u8 = new Uint8Array(len);
    for (let i = 0; i < len; i++) u8[i] = bin.charCodeAt(i);
    return u8.buffer;
  }

  Snd.init = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = Snd.muted ? 0 : 1; master.connect(ctx.destination);
      const src = window.SFX_B64 || {};
      Object.keys(src).forEach(k => {
        try {
          ctx.decodeAudioData(b64ToBuf(src[k]), b => { buf[k] = b; }, () => {});
        } catch (e) { /* ignore */ }
      });
      Snd.ready = true;
    } catch (e) { Snd.ready = false; }
  };

  Snd.play = function (name, o) {
    if (!ctx || !buf[name] || Snd.muted) return null;
    o = o || {};
    try {
      const s = ctx.createBufferSource(); s.buffer = buf[name];
      s.playbackRate.value = o.rate || 1;
      const g = ctx.createGain(); g.gain.value = (o.vol == null ? 1 : o.vol) * Snd.vol.sfx;
      let node = g;
      if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); g.connect(p); node = p; }
      s.connect(g); node.connect(master);
      s.start(ctx.currentTime + (o.delay || 0));
      return s;
    } catch (e) { return null; }
  };

  /* a footfall: a short thump of noise, brighter on snow and rock than on grass */
  Snd.step = function (vol, bright) {
    if (!ctx || Snd.muted || ctx.state !== 'running') return;
    try {
      const n = (ctx.sampleRate * 0.11) | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.4);
      const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = 0.8 + Math.random() * 0.4;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = (bright || 1000) * (0.85 + Math.random() * 0.3);
      const g = ctx.createGain(); g.gain.value = vol * Snd.vol.sfx * 1.6;
      s.connect(f); f.connect(g); g.connect(master); s.start();
    } catch (e) { /* ignore */ }
  };

  /* a camera shutter: two dry clicks */
  Snd.shutter = function () {
    if (!ctx || Snd.muted || ctx.state !== 'running') return;
    try {
      for (const q of [[0, 0.03, 3800, 0.9], [0.075, 0.045, 2400, 0.7]]) {
        const n = (ctx.sampleRate * q[1]) | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
        const s = ctx.createBufferSource(); s.buffer = b;
        const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = q[2]; f.Q.value = 1.2;
        const g = ctx.createGain(); g.gain.value = q[3] * Snd.vol.sfx * 1.8;
        s.connect(f); f.connect(g); g.connect(master); s.start(ctx.currentTime + q[0]);
      }
    } catch (e) { /* ignore */ }
  };

  Snd.heartbeat = function (on) {
    if (!ctx || !buf.heartbeat) return;
    if (on && !hb) {
      const s = ctx.createBufferSource(); s.buffer = buf.heartbeat; s.loop = true;
      const g = ctx.createGain(); g.gain.value = 0.0001; s.connect(g); g.connect(master); s.start();
      g.gain.linearRampToValueAtTime(0.8 * Snd.vol.sfx, ctx.currentTime + 0.4);
      hb = { s, g };
    } else if (!on && hb) {
      const h = hb; hb = null;
      h.g.gain.cancelScheduledValues(ctx.currentTime);
      h.g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      setTimeout(() => { try { h.s.stop(); } catch (e) {} }, 400);
    }
  };

  /* looping beds (ambience / music) on <audio> elements with cross-fades */
  function setLoop(kind, name, vol) {
    const cur = loops[kind];
    if (cur && cur.name === name) { cur.target = vol; return; }
    if (cur) { cur.target = 0; cur.dying = true; (loops[kind + '_old'] = cur); }
    if (!name) { delete loops[kind]; return; }
    const el = new Audio('assets/audio/' + name + '.mp3');
    el.loop = true; el.volume = 0; el.preload = 'auto';
    const L = { el, name, target: vol, v: 0 };
    loops[kind] = L;
    const p = el.play(); if (p && p.catch) p.catch(() => { L.blocked = true; });
  }
  Snd.amb = function (name) { setLoop('amb', name, Snd.vol.amb); };
  Snd.music = function (name) { setLoop('mus', name, Snd.vol.mus); };
  Snd.duck = function (f) { if (loops.mus) loops.mus.target = Snd.vol.mus * f; };

  Snd.tick = function (dt) {
    Object.keys(loops).forEach(k => {
      const L = loops[k]; if (!L) return;
      if (L.blocked && ctx && ctx.state === 'running') { L.blocked = false; const p = L.el.play(); if (p && p.catch) p.catch(() => { L.blocked = true; }); }
      const tgt = Snd.muted ? 0 : L.target;
      const sp = dt * 0.7;
      if (L.v < tgt) L.v = Math.min(tgt, L.v + sp); else if (L.v > tgt) L.v = Math.max(tgt, L.v - sp);
      // soften the loop seam
      let seam = 1; const d = L.el.duration;
      if (d && isFinite(d) && d > 4) { const t = L.el.currentTime; seam = Math.min(1, t / 0.6, (d - t) / 0.6); if (seam < 0.15) seam = 0.15; }
      L.el.volume = Math.max(0, Math.min(1, L.v * seam));
      if (L.dying && L.v <= 0.001) { try { L.el.pause(); } catch (e) {} delete loops[k]; }
    });
  };

  Snd.setMuted = function (m) {
    Snd.muted = m; if (master) master.gain.value = m ? 0 : 1;
  };
  Snd.ui = function () { Snd.play('click', { vol: 0.5 }); };
})();

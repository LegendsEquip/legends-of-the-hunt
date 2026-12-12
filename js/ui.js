/* LEGENDS OF THE HUNT — save game, screens, shops */
(function () {
  'use strict';
  const Game = (window.Game = {});
  const $ = id => document.getElementById(id);
  const KEY = 'loth_save_v2', JKEY = 'loth_judge_v2', PREF = 'loth_pref_v2';
  const fmt = n => Math.round(n).toLocaleString();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let S = null, judge = false, curZone = 'pines', lodgeTab = 'legends', screen = 'title';
  let fogR = {}, fogInit = false, fogRaf = 0, tokPos = null;

  /* ------------------------------------------------------------ save */
  function fresh(j) {
    const s = { v: 2, gold: 0, renown: 0, weapons: ['22'], weapon: '22', gear: [], relics: [], zones: ['pines'], best: {}, uniq: {},
      hunts: {}, pityU: {}, pityR: {}, tut: 0, judge: !!j, stats: { shots: 0, hits: 0, earned: 0, hunts: 0 },
      man: {}, sites: {}, rat: j ? 99 : 3, pos: null, photos: {}, wanted: {} };
    if (j) {
      s.gold = 250000; s.renown = 22000; s.weapons = D.WEAPONS.map(w => w.id); s.weapon = 'lance';
      s.gear = D.GEAR.map(g => g.id); s.relics = D.RELICS.map(r => r.id); s.zones = D.ZONES.map(z => z.id);
    }
    return s;
  }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  Game.save = function () { store(judge ? JKEY : KEY, S); };
  function loadSlot(j) {
    judge = j; S = read(j ? JKEY : KEY);
    if (!S || S.v !== 2) S = fresh(j);
    S.man = S.man || {}; S.sites = S.sites || {}; S.photos = S.photos || {}; S.wanted = S.wanted || {}; if (S.rat == null) S.rat = j ? 99 : 3;
    Game.S = S; fogR = {}; fogInit = false; tokPos = null;
  }
  Game.has = id => S.gear.indexOf(id) >= 0 || S.relics.indexOf(id) >= 0;
  Game.knows = id => !!(S.man[id] || S.best[id]);          // field-manual page read, or one already bagged
  Game.ownsWeapon = id => S.weapons.indexOf(id) >= 0;
  Game.rank = function (r) {
    r = r == null ? S.renown : r; let i = 0;
    for (let q = 0; q < D.RANKS.length; q++) if (r >= D.RANKS[q][0]) i = q;
    const nx = D.RANKS[i + 1];
    return { i, name: D.RANKS[i][1], next: nx ? nx[0] : null, nextName: nx ? nx[1] : null, base: D.RANKS[i][0] };
  };
  Game.recordKill = function (id, score, gold, ren) {
    const b = S.best[id] || (S.best[id] = { k: 0, s: 0, t: Date.now() });
    b.k++; if (score > b.s) b.s = score;
    S.gold += gold; S.renown += ren; S.stats.earned += gold;
    if (D.C[id].rar === 'x') S.uniq[id] = Date.now();
    Game.save();
  };
  /* photographs: a first print of a species pays, and so does a better one; renown only for creatures of legend */
  const photoVal = (c, q) => c.gold * (c.rar === 'x' ? 0.12 : 0.15) * (0.5 + q / 100);
  Game.recordPhoto = function (id, p) {
    const c = D.C[id], R = D.RAR[c.rar], old = S.photos[id], first = !old, better = !!old && p.q > old.q;
    const rb = c.rar === 'x' ? 750 : Math.round(R.renown * 0.5);
    let gold = 0, ren = 0;
    if (first || better) {
      gold = Math.max(first ? 5 : 0, Math.round((photoVal(c, p.q) - (old ? photoVal(c, old.q) : 0)) / 5) * 5);
      ren = Math.max(0, Math.round(rb * (p.s - (old ? old.s : 0)) / 3));
      S.photos[id] = { q: p.q, s: Math.max(p.s, old ? old.s : 0), tag: p.tag, z: p.z, t: Date.now(), n: (old ? old.n : 0) + 1, hn: S.stats.hunts + 1,
        pre: old ? old.pre : !S.best[id], r: p.r };
    } else old.n++;
    S.gold += gold; S.renown += ren; S.stats.earned += gold; S.stats.photos = (S.stats.photos || 0) + 1;
    Game.save();
    return { gold, ren, first, better };
  };
  const stars = n => '<i>' + '★★★'.slice(0, n) + '</i>' + '☆☆☆'.slice(0, 3 - n);
  const photoCount = () => D.CL.filter(c => S.photos[c.id]).length;
  function paintPrints(root) { root.querySelectorAll('canvas[data-print]').forEach(cv => { const p = S.photos[cv.dataset.print]; if (p) Hunt.photo(cv, p.r); }); }
  Game.giveRelic = function (id) { if (S.relics.indexOf(id) < 0) S.relics.push(id); Game.save(); };
  const counts = () => {
    let m = 0, g = 0, u = 0;
    D.CL.forEach(c => { if (S.best[c.id]) { if (c.rar === 'g') g++; else m++; if (c.rar === 'x') u++; } });
    return { m, g, u };
  };

  /* ------------------------------------------------------------ helpers */
  function toast(msg, cls) {
    const t = $('toast'); t.textContent = msg; t.className = 'show ' + (cls || '');
    clearTimeout(toast._t); toast._t = setTimeout(() => (t.className = ''), 2600);
  }
  function show(name) {
    screen = name;
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('show', s.id === 's-' + name));
    closeModal();
    if (name === 'title') { Snd.music('music_title'); Snd.amb(null); }
    else if (name === 'lodge') { Snd.music('music_map'); Snd.amb('amb_lodge'); }
    else { Snd.music('music_map'); Snd.amb(null); }
  }
  function fadeTo(fn) {
    const f = $('fade'); f.classList.add('on');
    setTimeout(() => { fn(); setTimeout(() => f.classList.remove('on'), 80); }, 380);
  }
  function modal(html, cls) { $('modal-box').className = 'modal-box ' + (cls || ''); $('modal-box').innerHTML = html; $('modal').classList.remove('hidden'); }
  function closeModal() { $('modal').classList.add('hidden'); }
  Game.closeModal = closeModal;

  function topbar(el, title) {
    const r = Game.rank(), c = counts();
    const pct = r.next ? Math.min(100, (S.renown - r.base) / (r.next - r.base) * 100) : 100;
    $(el).innerHTML =
      '<div class="tb-l"><div class="tb-logo">Legends <i>of the</i> Hunt</div><div class="tb-title">' + title + '</div></div>' +
      '<div class="tb-c"><div class="rank"><span class="rk">' + r.name + '</span>' +
      '<div class="rbar"><i style="width:' + pct + '%"></i></div>' +
      '<span class="rn"><span class="star"></span>' + fmt(S.renown) + (r.next ? ' / ' + fmt(r.next) + ' → ' + r.nextName : ' · max rank') + '</span></div></div>' +
      '<div class="tb-r"><div class="pill" title="Mythic species discovered"><span class="paw"></span>' + c.m + '/' + D.MYTHIC_TOTAL + '</div>' +
      '<div class="pill" title="Field Manual pages found"><span class="bk"></span>' + manCount() + '/' + D.CL.length + '</div>' +
      '<div class="pill" title="Rations: one is spent to search a site on the World Map. Every hunt restocks one."><span class="rat"></span>' + (judge ? '∞' : S.rat) + '</div>' +
      '<div class="pill gold"><span class="coin"></span>' + fmt(S.gold) + '</div>' +
      '<button class="btn sm' + (screen === 'map' ? ' act' : '') + '" data-go="map">World Map</button>' +
      '<button class="btn sm' + (screen === 'lodge' ? ' act' : '') + '" data-go="lodge">Trophy Lodge</button>' +
      '<button class="btn sm' + (screen === 'armory' ? ' act' : '') + '" data-go="armory">Armory</button>' +
      '<button class="btn sm ghost" data-go="title" title="Back to title">⌂</button></div>';
  }
  function go(name) {
    Snd.ui();
    if (name === 'map') { show('map'); renderMap(); }
    else if (name === 'lodge') { show('lodge'); renderLodge(); }
    else if (name === 'armory') { show('armory'); renderArmory(); }
    else { show('title'); renderTitle(); }
  }
  Game.go = go;

  /* ------------------------------------------------------------ title */
  function renderTitle() {
    const has = !!read(KEY);
    $('b-continue').style.display = (has || judge) ? '' : 'none';
    $('b-new').textContent = has && !judge ? 'New Expedition' : 'Begin Expedition';
    $('judge').checked = judge;
  }

  function howTo() {
    modal('<h2>How to Hunt</h2><div class="how">' +
      '<div><b>Walk</b><span>W A S D walks you through the hunting ground. Hold Shift to run — fast, but everything hears you. Hold C to sneak. Stand still and you are silent.</span></div>' +
      '<div><b>Look</b><span>Move the mouse. Push it to the screen edges to turn your head. Trees and rocks hide game and stop bullets, so move for a clear line.</span></div>' +
      '<div><b>Scope</b><span>Right-click or Space raises your scope; the mouse wheel zooms it. Hold Shift to hold your breath and steady the crosshair.</span></div>' +
      '<div><b>Fire</b><span>Left-click. R reloads, 1–6 swaps weapons.</span></div>' +
      '<div><b>Camera</b><span>Press V to raise your camera, wheel to zoom, click for the shutter. Every species you photograph goes in your Lodge album and pays gold. A trophy photographed before the shot is worth 25% more, and a one-of-a-kind can only ever be photographed alive.</span></div>' +
      '<div><b>Kill shot</b><span>Every creature has <u>one kill spot</u>, usually the head, sometimes the heart or stranger. Hit it and the animal drops on the spot for a bonus. Anything else only wounds it, and wounded animals run or charge. <u>One-of-a-kind creatures</u> are harder: their kill spot is much smaller, and no other hit does anything at all.</span></div>' +
      '<div><b>Field Manual</b><span>Explore the World Map. Search the cabins, ruins and standing stones for manual pages. Once you hold a creature’s page, its kill spot is ringed in red in your scope.</span></div>' +
      '<div><b>Wanted posters</b><span>Every site you search has a Wanted poster for one creature of that land. Photograph it, travel back to the site and hand in the print for gold, renown and a ration.</span></div>' +
      '<div><b>Know your quarry</b><span><i style="color:#b9b29c">Common game</i> pays a little gold but earns <u>no</u> Mythic Renown. <i style="color:#5fd08a">Uncommon</i>, <i style="color:#55aaff">Rare</i> and <i style="color:#c98bff">Legendary</i> creatures build your renown and unlock new lands.</span></div>' +
      '<div><b>One of a Kind</b><span>Each land hides a single <i style="color:#ffcf40">one-of-a-kind</i> legend. There is only one in the whole world — bag it for the richest bounty in the land and a golden plaque in your Lodge.</span></div>' +
      '<div><b>Upgrade</b><span>Tougher hides need heavier weapons from the Armory. Relics that glint on the ground unlock the creatures nothing else can touch.</span></div>' +
      '<div><b>Careful</b><span>Aggressive beasts charge when provoked. Drop them before they reach you or lose precious daylight.</span></div>' +
      '</div><div class="m-btns"><button class="btn gold" data-close>Got it</button></div>', 'narrow');
  }

  /* ------------------------------------------------------------ world map */
  function zoneState(z) {
    if (S.zones.indexOf(z.id) >= 0) return 'open';
    return S.renown >= z.need ? 'ready' : 'locked';
  }
  /* ---- sites and the field manual ---- */
  const SITE_ICON = {
    cabin: 'M3 11.5 12 4l9 7.5V20H3zM10 20v-5h4v5',
    tower: 'M9.5 21l1-12h3l1 12zM8 9h8l-1.2-4.5H9.2zM11 5V2.5',
    ruin: 'M3.5 20.5h17M6 20V8.5M10.5 20V6M15 20V9.5M19 20v-7M4.5 6h8',
    stones: 'M4.5 20.5V9.5l3-1v12zM10.5 20.5v-15l3 1v14zM16.5 20.5v-9l3 1v8z',
    camp: 'M2.5 20.5 12 4.5l9.5 16zM12 20.5v-7',
    cairn: 'M6 20.5h12a2 2 0 0 0 0-4H6a2 2 0 0 0 0 4zM8 16.5h8a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4zM10 12.5h4a2 2 0 0 0 0-4h-4a2 2 0 0 0 0 4z'
  };
  const manCount = () => D.CL.filter(c => Game.knows(c.id)).length;
  const zoneOf = id => D.ZONES.find(q => q.id === id);
  function sitePages(zid, k) {                     // which pages a site holds: game first, then rarer and rarer
    const z = zoneOf(zid);
    if (k === 0) return z.list.filter(c => c.rar === 'g');
    const m = z.list.filter(c => c.rar !== 'g').sort((a, b) => 'urlx'.indexOf(a.rar) - 'urlx'.indexOf(b.rar));
    return m.filter((c, i) => 1 + Math.floor(i * 3 / m.length) === k);
  }
  function siteOfCreature(id) {
    const zid = D.C[id].zone;
    for (let k = 0; k < 4; k++) if (sitePages(zid, k).some(c => c.id === id)) return { zid, k, name: SITES[zid][k][0] };
    return null;
  }
  const siteDone = (zid, k) => !!S.sites[zid + ':' + k];
  const siteVisible = (zid, k) => S.zones.indexOf(zid) >= 0 && (k === 0 || siteDone(zid, k - 1));
  const siteCost = k => (judge || k === 0) ? 0 : 1;
  /* wanted posters: every searched site asks for a photograph of one creature of its land, and pays when you bring the print back */
  const WANT_MULT = { g: 2.5, u: 1.5, r: 0.8, l: 0.4, x: 0.25 };
  function wantedTarget(zid, k) {
    const paid = S.wanted[zid + ':' + k]; if (paid) return D.C[paid.id];
    const p = sitePages(zid, k);
    if (k === 0) return p.reduce((a, b) => (b.gold > a.gold ? b : a));
    const c = p[p.length - 1];
    if (c.rar !== 'x' || !S.uniq[c.id] || S.photos[c.id]) return c;
    const used = [1, 2].map(i => { const q = sitePages(zid, i); return q[q.length - 1]; });      // the unique is gone and was never photographed
    const rest = zoneOf(zid).list.filter(q => q.rar !== 'g' && q.rar !== 'x' && used.indexOf(q) < 0).sort((a, b) => 'url'.indexOf(a.rar) - 'url'.indexOf(b.rar));
    return rest[rest.length - 1] || used[1];
  }
  function wantedInfo(zid, k) {
    const c = wantedTarget(zid, k), z = zoneOf(zid), key = zid + ':' + k, paid = S.wanted[key] || null, ph = S.photos[c.id] || null;
    const need = (c.rar === 'g' || c.rar === 'x') ? 1 : 2;
    const gold = Math.round(Math.max(50 * z.n * (k + 1), c.gold * WANT_MULT[c.rar]) / 5) * 5;
    const ren = c.rar === 'x' ? 1500 : Math.round(D.RAR[c.rar].renown * 1.5 / 5) * 5;
    return { c, z, k, key, name: SITES[zid][k][0], need, gold, bonus: Math.round(gold * 0.5 / 5) * 5, ren, paid, ph, ready: !paid && !!ph && ph.s >= need };
  }
  Game.wantedIn = zid => [0, 1, 2, 3].filter(k => siteDone(zid, k) && !S.wanted[zid + ':' + k]).map(k => wantedInfo(zid, k));
  Game.wanted = function (id) {                       // the unpaid poster that asks for this species, if there is one
    const c = D.C[id]; if (!c) return null;
    return Game.wantedIn(c.zone).filter(w => w.c.id === id)[0] || null;
  };
  const wantedPaid = () => Object.keys(S.wanted).length;
  const plainName = c => c.name.replace(/^The /, '').replace(/,.*$/, '');
  function poster(w, paidNow) {
    const c = w.c, R = D.RAR[c.rar], ph = w.ph;
    let status;
    if (w.paid) status = '<div class="w-st ok">Reward paid' + (paidNow ? ': +' + fmt(paidNow.gold) + ' gold' + (paidNow.ren ? ', +' + fmt(paidNow.ren) + ' renown' : '') + (judge ? '' : ', +1 ration') : '') + '. Your print is pinned up in its place.</div>';
    else if (w.ready) status = '<div class="w-st ok">Your photograph will do' + (ph.s >= 3 ? ', and a ★★★ print earns the bonus.' : '. A ★★★ print would pay ' + fmt(w.bonus) + ' gold more.') + '</div>' +
      '<button class="btn gold" data-claim="' + w.key + '">Hand in the photograph</button>';
    else if (ph) status = '<div class="w-st">Your print is ' + stars(ph.s) + '. The poster asks for ' + stars(w.need) + ' or better: get closer and fill the frame.</div>';
    else status = '<div class="w-st">No photograph yet. Find one in ' + w.z.name + ', press <b>V</b> for your camera, then bring the print back here.</div>';
    return '<div class="wanted' + (w.paid ? ' paid' : w.ready ? ' due' : '') + '"><div class="w-pic' + (ph ? ' has' : '') + '">' +
      (ph ? '<canvas data-print="' + c.id + '" width="360" height="240"></canvas>' : '<img src="assets/c/' + c.id + '.webp" alt="">') + (w.paid ? '<span class="w-stamp">Paid</span>' : '') + '</div>' +
      '<div class="w-txt"><div class="w-h">Wanted <em>on film</em></div><div class="w-name">' + c.name + '</div>' +
      '<div class="w-req">' + (w.need > 1 ? 'A clear photograph, ' + stars(w.need) + ' or better' : c.rar === 'x' ? 'Any photograph, taken alive' : 'Any photograph') + ' · ' + R.name + '</div>' +
      '<div class="w-rew"><b>Reward</b> ' + fmt(w.gold) + ' gold' + (w.ren ? ' · ' + fmt(w.ren) + ' renown' : '') + ' · 1 ration<small>+' + fmt(w.bonus) + ' gold for a ★★★ print</small></div>' + status + '</div></div>';
  }
  function claimWanted(zid, k) {
    if (!siteDone(zid, k)) return;
    const w = wantedInfo(zid, k); if (!w.ready) return;
    const gold = w.gold + (w.ph.s >= 3 ? w.bonus : 0);
    S.wanted[w.key] = { id: w.c.id, t: Date.now(), gold, ren: w.ren, s: w.ph.s };
    S.gold += gold; S.renown += w.ren; S.stats.earned += gold; if (!judge) S.rat++;
    Game.save(); Snd.play('coin', { vol: 0.9 }); Snd.play('page', { vol: 0.7, delay: 0.2 }); if (w.ren) Snd.play('fanfare_rare', { vol: 0.5, rate: 1.12, delay: 0.3 });
    renderMap(); siteModal(zid, k, 0, { gold, ren: w.ren });
  }
  function reqLine(c) {
    const b = ['Tier ' + c.tier + ' hide · ' + D.WEAPONS[c.tier - 1].name + ' or heavier'];
    if (c.spirit) b.push('Spirit · needs the Fae-Sight Monocle or the Aether Lance');
    if (c.were) b.push('Silver only');
    if (c.req) b.push('Appears only if you carry ' + D.R[c.req].name);
    return b.join('<br>');
  }
  function manPage(c, fresh) {                     // one page of the manual, with the kill spot ringed
    const sp = SPR[c.id], q = (window.MANZ && MANZ[c.id]) || c.hd, R = D.RAR[c.rar], m = MAN[c.id];
    const ux = c.rar === 'x', bw = sp.w >= sp.h ? 124 : Math.round(124 * sp.w / sp.h), d = 2 * q[2] * Math.max(sp.w, sp.h) / sp.w * 100 * (ux ? 0.55 : 1);
    return '<div class="mp r-' + c.rar + (fresh ? ' fresh' : '') + '" data-cr="' + c.id + '"><div class="mp-pic"><div class="mp-im" style="width:' + bw + 'px;aspect-ratio:' + sp.w + '/' + sp.h + '">' +
      '<img src="assets/c/' + c.id + '.webp" alt="" loading="lazy"><i style="left:' + q[0] * 100 + '%;top:' + q[1] * 100 + '%;width:' + Math.max(ux ? 8 : 13, d).toFixed(1) + '%"></i></div></div>' +
      '<div class="mp-t"><b style="color:' + R.color + '">' + c.name + '</b><em>' + (ux ? 'The only way: ' : 'Kill shot: ') + m[0] + '</em><p>' + m[1] + (ux ? ' <b class="xo">One of a kind: body shots do nothing, and the spot is small.</b>' : '') + '</p><small>' + reqLine(c) + '</small></div></div>';
  }
  function manMissing(c) {
    const st = siteOfCreature(c.id), R = D.RAR[c.rar];
    return '<div class="mp miss r-' + c.rar + '"><div class="mp-pic"><div class="mp-im" style="width:96px"><img src="assets/c/' + c.id + '.webp" alt="" loading="lazy"></div></div>' +
      '<div class="mp-t"><b>? ? ?</b><em>' + R.name + ' · page missing</em><p>Said to be among the papers at <u>' + st.name + '</u>.</p></div></div>';
  }
  function siteModal(zid, k, justFound, paidNow) {
    const z = zoneOf(zid), st = SITES[zid][k], done = siteDone(zid, k), cost = siteCost(k), pages = sitePages(zid, k);
    let body;
    if (done) {
      body = (justFound ? '<div class="note good"><b>' + pages.length + ' Field Manual page' + (pages.length > 1 ? 's' : '') + ' found</b> and ' + fmt(justFound) + ' gold among the papers. Their kill spots are now ringed in your scope.</div>' : '') +
        '<div class="mp-grid">' + pages.map(c => manPage(c, !!justFound)).join('') + '</div>' +
        '<div class="w-lead">' + (justFound ? 'And nailed to the door, a poster:' : 'The poster on the door') + '</div>' + poster(wantedInfo(zid, k), paidNow) +
        (k < 3 ? '<p class="fine">A note in the margin points the way to <u>' + SITES[zid][k + 1][0] + '</u>. It is now marked on your map.</p>' : '<p class="fine">That is every page there is to find in ' + z.name + '.</p>');
    } else {
      const can = judge || S.rat >= cost;
      body = '<div class="site-search"><p>Searching takes most of a day. ' + (cost ? 'It will cost <b>1 ration</b> (you carry ' + (judge ? 'plenty' : S.rat) + ').' : 'You have supplies to spare for this one: <b>no cost</b>.') + '</p>' +
        '<button class="btn gold big" data-search="' + zid + ':' + k + '"' + (can ? '' : ' disabled') + '>Search the site</button>' +
        (can ? '' : '<div class="warnline">You are out of rations. Every hunt restocks one.</div>') + '</div>';
    }
    modal('<div class="site-head" style="background-image:url(assets/bg/' + zid + '_s.jpg)"><div><small>' + z.name + ' · site ' + (k + 1) + ' of 4</small><h2>' + st[0] + '</h2></div></div>' +
      '<div class="site-body"><p class="lore">' + st[4] + '</p>' + body +
      '<div class="m-btns"><button class="btn' + (done ? ' gold' : '') + '" data-close>' + (done ? 'Back to the map' : 'Leave it for now') + '</button></div></div>', 'card sitem');
    paintPrints($('modal-box'));
  }
  function searchSite(zid, k) {
    if (siteDone(zid, k) || !siteVisible(zid, k)) return;
    const cost = siteCost(k); if (!judge && S.rat < cost) return;
    const z = zoneOf(zid), gold = 25 * z.n * (k + 2);
    if (!judge) S.rat -= cost;
    S.sites[zid + ':' + k] = 1; sitePages(zid, k).forEach(c => (S.man[c.id] = 1)); S.gold += gold; S.stats.earned += gold;
    Game.save(); Snd.play('page', { vol: 1 }); Snd.play('coin', { vol: 0.6, delay: 0.35 });
    renderMap(); siteModal(zid, k, gold);
  }
  function travel(x, y, then) {                    // walk the hunter token across the map
    const far = !tokPos || Math.hypot(tokPos[0] - x, (tokPos[1] - y) * 0.5625) > 0.012;
    S.pos = [x, y]; Game.save();
    if (!far) { then && then(); return; }
    renderMap();
    if (then) setTimeout(then, 720);
  }
  function openSite(zid, k) {
    if (!siteVisible(zid, k)) return;
    const st = SITES[zid][k]; curZone = zid; Snd.ui();
    travel(st[1] - 0.02, st[2] + 0.012, () => { if (screen === 'map') siteModal(zid, k); });
  }
  function fogTargets() {
    const t = {};
    D.ZONES.forEach(z => {
      const stt = zoneState(z);
      if (stt === 'open') {
        t['z' + z.id] = [z.pin[0], z.pin[1], 0.19];
        SITES[z.id].forEach((q, k) => { if (siteVisible(z.id, k)) t['s' + z.id + k] = [q[1], q[2], siteDone(z.id, k) ? 0.105 : 0.07]; });
      } else if (stt === 'ready') t['z' + z.id] = [z.pin[0], z.pin[1], 0.075];
    });
    return t;
  }
  function drawFog() {
    const cv = $('map-fog'); if (!cv) return;
    const c = cv.getContext('2d'), W = cv.width, H = cv.height, t = fogTargets(); let moving = false;
    c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(16,19,25,0.84)'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 60; i++) {                 // banks of mist
      const x = ((i * 0.618034) % 1) * W, y = ((i * 0.754877 + 0.13) % 1) * H, r = (0.07 + ((i * 0.3819) % 1) * 0.11) * W;
      const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, 'rgba(170,180,190,0.17)'); g.addColorStop(1, 'rgba(170,180,190,0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    c.globalCompositeOperation = 'destination-out';
    for (const key in t) {
      const q = t[key]; let r = fogR[key];
      if (r == null) r = fogInit ? 0.015 : q[2];
      if (Math.abs(q[2] - r) > 0.0015) { r += (q[2] - r) * 0.06; moving = true; } else r = q[2];
      fogR[key] = r;
      const x = q[0] * W, y = q[1] * H, R = r * W, g = c.createRadialGradient(x, y, R * 0.3, x, y, R);
      g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, 6.3); c.fill();
    }
    c.globalCompositeOperation = 'source-over'; fogInit = true;
    cancelAnimationFrame(fogRaf);
    if (moving && screen === 'map') fogRaf = requestAnimationFrame(drawFog);
  }

  function renderMap() {
    topbar('topbar-map', 'World Map');
    if (!S.pos) S.pos = [D.ZONES[0].pin[0] - 0.042, D.ZONES[0].pin[1] - 0.006];
    const from = tokPos || S.pos, moved = Math.hypot(from[0] - S.pos[0], from[1] - S.pos[1]) > 0.004;
    let h = '<img class="map-img" src="assets/ui/worldmap.jpg" alt="World map" draggable="false"><canvas id="map-fog" width="960" height="540"></canvas>';
    if (moved) h += '<svg class="trail" viewBox="0 0 1600 900" preserveAspectRatio="none"><line x1="' + from[0] * 1600 + '" y1="' + from[1] * 900 + '" x2="' + S.pos[0] * 1600 + '" y2="' + S.pos[1] * 900 + '"/></svg>';
    D.ZONES.forEach(z => {
      if (S.zones.indexOf(z.id) < 0) return;
      SITES[z.id].forEach((q, k) => {
        if (!siteVisible(z.id, k)) return;
        const dn = siteDone(z.id, k), wn = dn ? wantedInfo(z.id, k) : null;
        h += '<button class="site ' + (dn ? 'done' + (wn.paid ? '' : wn.ready ? ' due' : ' want') : 'new') + '" data-site="' + z.id + ':' + k + '" style="left:' + q[1] * 100 + '%;top:' + q[2] * 100 + '%">' +
          '<span class="sm"><svg viewBox="0 0 24 24"><path d="' + SITE_ICON[q[3]] + '"/></svg></span><span class="sl">' + q[0] + '<small>' + (dn ? (wn.paid ? 'Searched · poster paid' : wn.ready ? 'Reward waiting: hand in your ' + plainName(wn.c) + ' photo' : 'Wanted on film: ' + wn.c.name) : siteCost(k) ? 'Search · 1 ration' : 'Search · free') + '</small></span></button>';
      });
    });
    D.ZONES.forEach(z => {
      const stt = zoneState(z), found = z.list.filter(c => S.best[c.id]).length, done = found === z.list.length;
      const uq = z.unique && S.uniq[z.unique.id];
      h += '<button class="pin ' + stt + (z.id === curZone ? ' sel' : '') + (done ? ' done' : '') + '" data-zone="' + z.id + '" style="left:' + z.pin[0] * 100 + '%;top:' + z.pin[1] * 100 + '%">' +
        '<span class="med">' + (stt === 'open' ? z.n : stt === 'ready' ? '!' : '<i class="lock"></i>') + '</span>' +
        '<span class="lbl">' + z.name + (uq ? ' <em>★</em>' : '') + '<small>' + (stt === 'open' ? found + '/' + z.list.length + ' species' : stt === 'ready' ? 'License available' : fmt(z.need) + ' renown') + '</small></span></button>';
    });
    h += '<div class="hunter" id="hunter" style="left:' + from[0] * 100 + '%;top:' + from[1] * 100 + '%" title="You are here"><svg viewBox="0 0 24 24"><path d="M12 2.5 14.6 9.4 21.5 12l-6.9 2.6L12 21.5l-2.6-6.9L2.5 12l6.9-2.6z"/></svg></div>';
    $('map-inner').innerHTML = h;
    tokPos = S.pos.slice();
    if (moved) { const el = $('hunter'), p = S.pos; el.getBoundingClientRect(); el.style.left = p[0] * 100 + '%'; el.style.top = p[1] * 100 + '%'; }
    drawFog();
    renderZonePanel();
  }
  function chip(c) {
    const known = !!S.best[c.id], R = D.RAR[c.rar], lock = c.req && !Game.has(c.req), pg = Game.knows(c.id);
    return '<div class="chip r-' + c.rar + (known ? ' known' : '') + '" title="' + esc(known || S.man[c.id] ? c.name + ' — ' + R.name + (known ? '' : ' (not yet bagged)') : '??? — ' + R.name + (lock ? ' (requires ' + D.R[c.req].name + ')' : '')) + '" data-cr="' + c.id + '">' +
      '<img src="assets/c/' + c.id + '.webp" alt="" loading="lazy">' + (lock && !known ? '<i class="lock"></i>' : '') + (c.rar === 'x' ? '<b>★</b>' : '') + (pg ? '<u class="pg" title="Kill spot known"></u>' : '') + '</div>';
  }
  function renderZonePanel() {
    const z = D.ZONES.find(q => q.id === curZone), stt = zoneState(z), p = $('zone-panel');
    if (stt === 'open') Hunt.preload(z.id);
    const found = z.list.filter(c => S.best[c.id]).length;
    const maxTier = Math.max.apply(null, z.list.map(c => c.tier)), w = D.W[S.weapon];
    const u = z.unique; let ul = '';
    if (u) {
      if (S.uniq[u.id]) ul = '<div class="uq got"><b>★ One of a Kind</b>' + u.name + ' — taken. It hangs in your Hall of Legends.</div>';
      else if (u.req && !Game.has(u.req)) ul = '<div class="uq"><b>★ One of a Kind</b>Something unique dwells here, but it will not show itself until you carry <u>' + D.R[u.req].name + '</u>' + (D.R[u.req].zone === z.id ? ' — a relic hidden in this very land.' : ' (found in ' + D.ZONES.find(q => q.id === D.R[u.req].zone).name + ').') + '</div>';
      else ul = '<div class="uq live"><b>★ One of a Kind</b>' + (S.best[u.id] ? u.name : 'A creature that exists only once') + ' roams here. Bounty: <span class="g">' + fmt(u.gold) + ' gold</span>, a quarter more with a photograph first. It falls only to a hit on its small kill spot. Every hunt raises the odds of a sighting.</div>';
    }
    const rel = D.R[z.relic], hasRel = Game.has(z.relic);
    let sl = '';
    if (stt === 'open') {
      const pages = z.list.filter(c => Game.knows(c.id)).length; let nx = -1, dn = 0;
      for (let k = 0; k < 4; k++) { if (siteDone(z.id, k)) dn++; else if (nx < 0) nx = k; }
      sl = '<div class="siteline"><span class="bk"></span><div><b>Field Manual · ' + pages + ' / ' + z.list.length + ' kill spots known</b>' +
        (nx >= 0 ? dn + ' of 4 sites searched. Next: <button class="lnk" data-site="' + z.id + ':' + nx + '">' + SITES[z.id][nx][0] + '</button> (' + (siteCost(nx) ? '1 ration' : 'free') + ')' : 'All four sites searched.') + '</div></div>';
    }
    let wl = '';
    if (stt === 'open') {
      const ws = [0, 1, 2, 3].filter(k => siteDone(z.id, k)).map(k => wantedInfo(z.id, k)), open = ws.filter(q => !q.paid);
      if (ws.length) wl = '<div class="wantline"><span class="wp"></span><div><b>Wanted on film · ' + (ws.length - open.length) + ' of 4 posters paid</b>' +
        (open.length ? open.map(q => '<button class="lnk' + (q.ready ? ' due' : '') + '" data-site="' + q.key + '">' + q.c.name + '</button> ' +
          (q.ready ? '<em>reward waiting at ' + q.name + '</em>' : '<small>' + q.name + '</small>')).join('<br>') : ws.length < 4 ? 'Search the next site for another poster.' : 'Every poster in this land is paid.') + '</div></div>';
    }
    let act = '';
    if (stt === 'open') act = '<button class="btn gold big wide" id="b-hunt">Begin Hunt</button>' +
      (z.list.filter(c => c.rar !== 'g' && c.tier > w.tier).length > z.list.filter(c => c.rar !== 'g').length / 2 ? '<div class="warnline">Your ' + w.name + ' (Tier ' + w.tier + ') is light for this country — most hides here will turn it. Tier ' + maxTier + ' is the heaviest. Visit the Armory.</div>' : '');
    else if (stt === 'ready') act = '<button class="btn gold big wide" id="b-license"' + (S.gold < z.fee ? ' disabled' : '') + '>Buy Hunting License — ' + fmt(z.fee) + ' gold</button>' + (S.gold < z.fee ? '<div class="warnline">You need ' + fmt(z.fee - S.gold) + ' more gold.</div>' : '');
    else act = '<button class="btn big wide" disabled>Locked</button><div class="warnline">Requires ' + fmt(z.need) + ' Mythic Renown (you have ' + fmt(S.renown) + ') and a ' + fmt(z.fee) + ' gold license. Only mythical creatures earn renown.</div>';
    p.innerHTML = '<div class="zp-img" style="background-image:url(assets/bg/' + z.id + '_s.jpg)"><div><small>Hunting ground ' + z.n + ' of 9</small><h2>' + z.name + '</h2><i>' + z.sub + '</i></div></div>' +
      '<div class="zp-body"><p>' + z.desc + '</p>' +
      '<div class="zp-h">Bestiary <span>' + found + ' / ' + z.list.length + ' discovered</span></div>' +
      '<div class="chips">' + z.list.map(chip).join('') + '</div>' +
      '<div class="legend"><i class="r-g"></i>Game <i class="r-u"></i>Uncommon <i class="r-r"></i>Rare <i class="r-l"></i>Legendary <i class="r-x"></i>One of a kind</div>' +
      sl + wl + ul +
      '<div class="relicline' + (hasRel ? ' got' : '') + '"><img src="assets/i/' + z.relic + '.webp" alt=""><div><b>' + (hasRel ? rel.name : 'Hidden relic') + '</b>' + (hasRel ? rel.desc : 'A relic lies somewhere in this land. Watch the ground for a glint while you hunt.') + '</div></div>' +
      '</div><div class="zp-act">' + act + '</div>';
  }
  function startHunt() {
    Snd.init(); Snd.play('page', { vol: 0.8 });
    const zid = curZone, ready = Hunt.preload(zid), f = $('fade');
    f.classList.add('on', 'load');
    Promise.all([ready, new Promise(r => setTimeout(r, 420))]).then(() => {
      document.querySelectorAll('.screen').forEach(s => s.classList.remove('show')); closeModal(); screen = 'hunt'; Hunt.start(zid);
      setTimeout(() => f.classList.remove('on', 'load'), 80);
    });
  }
  function buyLicense() {
    const z = D.ZONES.find(q => q.id === curZone);
    if (S.gold < z.fee || S.renown < z.need) return;
    S.gold -= z.fee; S.zones.push(z.id); Game.save();
    Snd.play('unlock', { vol: 1 }); toast(z.name + ' unlocked!', 'good'); renderMap();
  }

  /* ------------------------------------------------------------ results */
  Game.endHunt = function (res) {
    const z = D.ZONES.find(q => q.id === res.zone);
    S.hunts[z.id] = (S.hunts[z.id] || 0) + 1; S.stats.hunts++; S.stats.shots += res.shots; S.stats.hits += res.hits;
    const u = z.unique;
    if (u && !S.uniq[u.id]) S.pityU[z.id] = res.uniqueSeen ? 1 : (S.pityU[z.id] || 0) + 1;
    if (!Game.has(z.relic)) S.pityR[z.id] = (S.pityR[z.id] || 0) + 1;
    const gotRat = !judge && S.rat < 9; if (gotRat) S.rat++;
    const before = Game.rank(S.renown - res.ren), after = Game.rank();
    Game.save();
    show('map'); renderMap();
    const myth = res.bag.filter(b => D.C[b.id].rar !== 'g'), game = res.bag.length - myth.length;
    const pm = {};                                   // the hunt's photographs, best print of each species
    (res.pics || []).forEach(p => {
      const e = pm[p.id] || (pm[p.id] = { id: p.id, q: -1, gold: 0, ren: 0, first: false });
      e.gold += p.gold; e.ren += p.ren; e.first = e.first || p.first;
      if (p.q > e.q) { e.q = p.q; e.s = p.s; e.tag = p.tag; e.r = p.r; }
    });
    const pics = Object.keys(pm).map(q => pm[q]).sort((a, b) => 'gurlx'.indexOf(D.C[b.id].rar) - 'gurlx'.indexOf(D.C[a.id].rar) || b.q - a.q);
    const pcards = pics.map((p, i) => {
      const c = D.C[p.id], R = D.RAR[c.rar];
      return '<div class="pc r-' + c.rar + '"><div class="mat"><canvas width="300" height="200" data-pic="' + i + '"></canvas></div><div class="rn" style="color:' + R.color + '">' + c.name + '</div>' +
        '<div class="rs">' + stars(p.s) + ' · ' + p.tag + '</div><div class="rg">' + (p.gold || p.ren ? '+' + fmt(p.gold) + 'g' + (p.ren ? ' · +' + fmt(p.ren) + '★' : '') : 'already on file') + '</div>' +
        (p.first ? '<div class="tags"><em class="new">NEW</em></div>' : '') + '</div>';
    }).join('');
    let cards = res.bag.slice().sort((a, b) => 'gurlx'.indexOf(D.C[b.id].rar) - 'gurlx'.indexOf(D.C[a.id].rar) || b.gold - a.gold).map(b => {
      const c = D.C[b.id], R = D.RAR[c.rar];
      return '<div class="rc r-' + c.rar + '"><div class="rimg"><img src="assets/c/' + c.id + '.webp" alt=""></div><div class="rn" style="color:' + R.color + '">' + c.name + '</div>' +
        '<div class="rs">' + R.short + ' · score ' + b.score + '</div><div class="rg">+' + fmt(b.gold) + 'g' + (b.ren ? ' · +' + fmt(b.ren) + '★' : '') + '</div>' +
        '<div class="tags">' + (b.first ? '<em class="new">NEW</em>' : '') + (b.crit ? '<em class="crit">KILL SHOT</em>' : '') + (b.record ? '<em class="rec">RECORD</em>' : '') + (b.doc ? '<em class="doc">ON FILM</em>' : '') + '</div></div>';
    }).join('');
    if (!cards) cards = '<div class="empty">You came back empty-handed. The creatures of ' + z.name + ' live to be rumoured another day.</div>';
    let notes = '';
    if (after.i > before.i) { notes += '<div class="note rankup"><b>Promoted!</b> You are now a <u>' + after.name + '</u>.</div>'; setTimeout(() => Snd.play('unlock', { vol: 0.9 }), 500); }
    if (res.relic) notes += '<div class="note relic"><img src="assets/i/' + res.relic + '.webp" alt=""><div><b>Relic found — ' + D.R[res.relic].name + '</b>' + D.R[res.relic].desc + '</div></div>';
    const wseen = {};
    (res.pics || []).forEach(p => {
      if (wseen[p.id]) return; wseen[p.id] = 1;
      const wn = Game.wanted(p.id); if (!wn) return;
      notes += wn.ready ? '<div class="note want"><div><b>Wanted poster filled.</b> Take your ' + plainName(D.C[p.id]) + ' photograph back to <u>' + wn.name + '</u> on the World Map: ' + fmt(wn.gold + (wn.ph.s >= 3 ? wn.bonus : 0)) + ' gold' + (wn.ren ? ' and ' + fmt(wn.ren) + ' renown are' : ' is') + ' waiting.</div></div>'
        : '<div class="note"><div><b>Not quite.</b> The poster at ' + wn.name + ' wants a clearer ' + plainName(D.C[p.id]) + ' photograph: ★★ or better.</div></div>';
    });
    if (res.uniqueSeen && u && !S.uniq[u.id]) notes += '<div class="note warn"><b>It got away.</b> The one-of-a-kind creature of ' + z.name + ' slipped back into legend… for now.' + (S.photos[u.id] ? ' Its photograph hangs in your Hall of Legends.' : '') + '</div>';
    if (game && !myth.length && !res.ren) notes += '<div class="note"><b>Only common game today.</b> Gold in your pocket, but no Mythic Renown — only creatures of legend count toward your rank.</div>';
    D.ZONES.forEach(q => { if (S.zones.indexOf(q.id) < 0 && S.renown >= q.need && S.renown - res.ren < q.need) notes += '<div class="note good"><b>New land!</b> Your renown now qualifies you for a <u>' + q.name + '</u> hunting license.</div>'; });
    const left = D.ZONES.some(q => S.zones.indexOf(q.id) >= 0 && !siteDone(q.id, 3));
    if (gotRat && left) notes += '<div class="note"><b>+1 ration.</b> You carry ' + S.rat + '. Spend one on the World Map to search a site for Field Manual pages.</div>';
    const wounded = res.hits - res.bag.length;
    if (wounded >= 3 && wounded > res.bag.length) notes += '<div class="note warn"><b>' + wounded + ' wounded, ' + res.bag.length + ' bagged.</b> Body shots only wound. Find the Field Manual pages for this land and aim for the red ring.</div>';
    const nextW = D.WEAPONS.find(w2 => !Game.ownsWeapon(w2.id));
    if (nextW && S.gold >= nextW.cost) notes += '<div class="note good"><b>Armory:</b> you can afford the <u>' + nextW.name + '</u>.</div>';
    const acc = res.shots ? Math.round(res.hits / res.shots * 100) : 0;
    modal('<div class="res-head"><small>Back at camp</small><h2>' + z.name + '</h2></div>' +
      '<div class="res-tot"><div><span class="coin"></span><b>' + fmt(res.gold) + '</b><small>gold earned</small></div>' +
      '<div><span class="star"></span><b>' + fmt(res.ren) + '</b><small>mythic renown</small></div>' +
      '<div><b>' + myth.length + '</b><small>mythical trophies</small></div>' +
      '<div><b>' + game + '</b><small>common game<br>(no renown)</small></div>' +
      (pics.length ? '<div><b>' + pics.length + '</b><small>species<br>photographed</small></div>' : '') +
      '<div><b>' + acc + '%</b><small>accuracy</small></div></div>' +
      notes + (pics.length ? '<div class="res-sub">Photographs</div><div class="res-pics">' + pcards + '</div><div class="res-sub">Trophies</div>' : '') + '<div class="res-cards">' + cards + '</div>' +
      '<div class="m-btns"><button class="btn gold" id="b-again">Hunt Again</button><button class="btn" data-close>World Map</button><button class="btn" data-go="lodge">Trophy Lodge</button><button class="btn" data-go="armory">Armory</button></div>', 'wide');
    document.querySelectorAll('#modal-box canvas[data-pic]').forEach(cv => Hunt.photo(cv, pics[+cv.dataset.pic].r));
    Snd.play('page', { vol: 0.7 });
  };

  /* ------------------------------------------------------------ trophy lodge */
  function plaque(c, big) {
    const b = S.best[c.id], R = D.RAR[c.rar];
    return '<div class="plaque r-' + c.rar + (b ? ' known' : '') + (big ? ' big' : '') + '" data-cr="' + c.id + '">' +
      '<div class="wood"><img src="assets/c/' + c.id + '.webp" alt="" loading="lazy"></div>' +
      '<div class="brass"><b>' + (b ? c.name : '? ? ?') + '</b><small>' + (b ? (c.rar === 'x' ? 'The only one' : '×' + b.k + ' · best ' + b.s) : R.name) + '</small></div></div>';
  }
  function frame(c, big) {                         // a framed photograph, or the empty frame waiting for one
    const p = S.photos[c.id], R = D.RAR[c.rar];
    if (!p) {
      const gone = c.rar === 'x' && S.uniq[c.id];
      return '<div class="frame nop r-' + c.rar + (gone ? ' gone' : '') + '"><div class="mat"><span>' + (gone ? 'Gone forever.<br>Never photographed.' : 'No photograph yet') + '</span></div>' +
        '<div class="cap"><b>' + (Game.knows(c.id) ? c.name : '? ? ?') + '</b><small>' + R.name + '</small></div></div>';
    }
    return '<div class="frame r-' + c.rar + '" data-ph="' + c.id + '"><div class="mat"><canvas width="' + (big ? 420 : 300) + '" height="' + (big ? 280 : 200) + '" data-print="' + c.id + '"></canvas></div>' +
      '<div class="cap"><b>' + c.name + '</b><small>' + stars(p.s) + ' · ' + p.tag + '</small></div></div>';
  }
  function photoCard(id) {
    const c = D.C[id], p = S.photos[id]; if (!p) return;
    const R = D.RAR[c.rar], z = zoneOf(c.zone);
    const note = c.rar === 'x' ? (S.uniq[id] ? 'The only photograph of it that will ever exist. It was taken before the shot.' : 'One of a kind, and still out there.')
      : S.best[id] ? (p.pre ? 'Photographed before one was ever brought home.' : 'On file beside the mount.') : 'Photographed in the wild. None has been brought home yet.';
    modal('<div class="pcard r-' + c.rar + '"><div class="mat"><canvas width="900" height="600" data-print="' + id + '"></canvas></div>' +
      '<div class="pc-cap"><div><small style="color:' + R.color + '">' + R.name + ' · ' + z.name + '</small><h2>' + c.name + '</h2></div>' +
      '<div class="pc-meta"><b>' + stars(p.s) + '</b><span>' + p.tag + ' · print quality ' + p.q + '</span><span>Hunt ' + p.hn + ' · ' + new Date(p.t).toLocaleDateString() + ' · ' + p.n + (p.n === 1 ? ' exposure' : ' exposures') + '</span></div></div>' +
      '<p class="pc-note">' + note + '</p><div class="m-btns"><button class="btn gold" data-close>Close</button></div></div>', 'card photo');
    paintPrints($('modal-box'));
  }
  function renderLodge() {
    topbar('topbar-lodge', 'Trophy Lodge');
    const c = counts();
    $('lodge-stats').innerHTML =
      '<div class="ls x"><b>' + c.u + '<i>/' + D.UNIQUE_TOTAL + '</i></b><span>One-of-a-Kind legends</span></div>' +
      '<div class="ls"><b>' + c.m + '<i>/' + D.MYTHIC_TOTAL + '</i></b><span>Mythical species</span></div>' +
      '<div class="ls g"><b>' + c.g + '<i>/' + D.GAME_TOTAL + '</i></b><span>Common game <em>(does not count toward rank)</em></span></div>' +
      '<div class="ls"><b>' + photoCount() + '<i>/' + D.CL.length + '</i></b><span>Species photographed</span></div>' +
      '<div class="ls"><b>' + fmt(S.stats.earned) + '</b><span>Lifetime gold</span></div>' +
      '<div class="ls"><b>' + (S.stats.shots ? Math.round(S.stats.hits / S.stats.shots * 100) : 0) + '%</b><span>Career accuracy</span></div>';
    let t = '<button class="tab' + (lodgeTab === 'legends' ? ' on' : '') + '" data-tab="legends">★ Hall of Legends</button>';
    D.ZONES.forEach(z => { const f = z.list.filter(q => S.best[q.id]).length; t += '<button class="tab' + (lodgeTab === z.id ? ' on' : '') + '" data-tab="' + z.id + '">' + z.name + ' <i>' + f + '/' + z.list.length + '</i></button>'; });
    t += '<button class="tab guide' + (lodgeTab === 'guide' ? ' on' : '') + '" data-tab="guide">Field Manual <i>' + manCount() + '/' + D.CL.length + '</i></button>';
    t += '<button class="tab alb' + (lodgeTab === 'album' ? ' on' : '') + '" data-tab="album">Photo Album <i>' + photoCount() + '/' + D.CL.length + '</i></button>';
    $('lodge-tabs').innerHTML = t;
    let h = '';
    if (lodgeTab === 'guide') {
      h += '<div class="hall-title">The Field Manual — where to put the bullet</div><p class="guide-intro">Pages are found by searching the sites on the World Map, or written the hard way: by bagging the creature. A known kill spot is ringed in red in your scope.</p>';
      D.ZONES.forEach(z => {
        const kn = z.list.filter(q => Game.knows(q.id)).length;
        h += '<div class="hall-title sub">' + z.name + ' <em>— ' + kn + ' of ' + z.list.length + ' pages</em></div><div class="mp-grid">' +
          z.list.map(q => Game.knows(q.id) ? manPage(q) : manMissing(q)).join('') + '</div>';
      });
    } else if (lodgeTab === 'album') {
      h += '<div class="hall-title">The Photo Album — a record of everything you have found</div><p class="guide-intro">Press <b>V</b> on a hunt to raise your camera. Every species you photograph is recorded here, whether or not you ever bring one home, and a closer, clearer print replaces the one on file. One-of-a-kind creatures can only be photographed alive. <b>Wanted posters paid: ' + wantedPaid() + ' / 36.</b></p>';
      D.ZONES.forEach(z => {
        const n = z.list.filter(q => S.photos[q.id]).length, ls = z.list.slice().sort((a, b) => 'gurlx'.indexOf(b.rar) - 'gurlx'.indexOf(a.rar));
        h += '<div class="hall-title sub">' + z.name + ' <em>— ' + n + ' of ' + z.list.length + ' photographed</em></div><div class="album">' + ls.map(q => frame(q)).join('') + '</div>';
      });
    } else if (lodgeTab === 'legends') {
      h += '<div class="hall-title">The Nine — each exists only once in all the world</div><div class="hall">' + D.CL.filter(q => q.rar === 'x').map(q => plaque(q, true)).join('') + '</div>' +
        '<div class="hall-title sub">Photographs of the Nine <em>— taken alive, or never</em></div><div class="album big">' + D.CL.filter(q => q.rar === 'x').map(q => frame(q, true)).join('') + '</div>' +
        '<div class="hall-title sub">Legendary trophies</div><div class="hall">' + D.CL.filter(q => q.rar === 'l').map(q => plaque(q)).join('') + '</div>';
    } else {
      const z = D.ZONES.find(q => q.id === lodgeTab);
      const myth = z.list.filter(q => q.rar !== 'g').sort((a, b) => 'urlx'.indexOf(b.rar) - 'urlx'.indexOf(a.rar));
      h += '<div class="hall-title">' + z.name + ' — creatures of legend</div><div class="hall">' + myth.map(q => plaque(q, q.rar === 'x')).join('') + '</div>' +
        '<div class="hall-title sub">Common game <em>— pays gold, earns no renown</em></div><div class="hall">' + z.list.filter(q => q.rar === 'g').map(q => plaque(q)).join('') + '</div>';
    }
    $('lodge-grid').innerHTML = h; $('lodge-grid').scrollTop = 0; paintPrints($('lodge-grid'));
  }
  function creatureCard(id) {
    const c = D.C[id], b = S.best[id], R = D.RAR[c.rar], z = D.ZONES.find(q => q.id === c.zone);
    const pg = Game.knows(id), st = siteOfCreature(id);
    const mk = pg ? '<div class="mk"><b>Kill shot</b>' + MAN[id][0].charAt(0).toUpperCase() + MAN[id][0].slice(1) + '.<span>' + MAN[id][1] + (c.rar === 'x' ? ' One of a kind: no other hit does anything, and the spot is small.' : '') + '</span></div>'
      : '<div class="mk unk"><b>Kill spot unknown</b>Its Field Manual page is said to be at <u>' + st.name + '</u>, on the World Map.</div>';
    if (!b) {
      modal('<div class="cc unknown"><div class="cc-img wood"><img src="assets/c/' + id + '.webp" alt=""></div><div class="cc-txt"><small style="color:' + R.color + '">' + R.name + '</small><h2>' + (pg ? c.name : '? ? ?') + '</h2>' +
        '<p>' + (pg ? 'You have read about it, but never brought one home. It lives in <b>' + z.name + '</b>.' : 'An undiscovered species of <b>' + z.name + '</b>. Bring one home to learn its name.') + '</p>' + mk +
        '<ul><li>Hide: <b>Tier ' + c.tier + '</b> — needs the ' + D.WEAPONS[c.tier - 1].name + ' or better</li>' +
        (c.req ? '<li>Will not appear without <b>' + D.R[c.req].name + '</b></li>' : '') + (c.spirit ? '<li>A spirit — ordinary rounds pass through</li>' : '') + (c.were ? '<li>Regenerates from anything but silver</li>' : '') + '</ul>' +
        '<div class="m-btns">' + (S.photos[id] ? '<button class="btn" data-ph="' + id + '">Photograph</button>' : '') + '<button class="btn gold" data-close>Close</button></div></div></div>', 'card');
      return;
    }
    modal('<div class="cc r-' + c.rar + '"><div class="cc-img wood"><img src="assets/c/' + id + '.webp" alt=""></div><div class="cc-txt"><small style="color:' + R.color + '">' + R.name + ' · ' + z.name + '</small><h2>' + c.name + '</h2>' +
      '<p class="lore">“' + c.lore + '”</p>' +
      '<div class="cc-stats"><div><b>' + (c.rar === 'x' ? '1 of 1' : '×' + b.k) + '</b><small>taken</small></div><div><b>' + b.s + '</b><small>best trophy score</small></div><div><b>' + fmt(c.gold) + '</b><small>base bounty</small></div><div><b>Tier ' + c.tier + '</b><small>hide</small></div></div>' +
      mk + (c.rar === 'g' ? '<p class="fine">Common game. Good eating, but it does not count toward Mythic Renown.</p>' : c.rar === 'x' ? '<p class="fine gold">One of a kind. There will never be another.</p>' : '<p class="fine">Earns ' + R.renown + ' Mythic Renown per trophy.</p>') +
      '<div class="m-btns">' + (S.photos[id] ? '<button class="btn" data-ph="' + id + '">Photograph</button>' : '') + '<button class="btn gold" data-close>Close</button></div></div></div>', 'card');
  }

  /* ------------------------------------------------------------ armory */
  function bar(v) { return '<span class="sb"><i style="width:' + Math.round(Math.max(0.06, Math.min(1, v)) * 100) + '%"></i></span>'; }
  function renderArmory() {
    topbar('topbar-armory', 'Armory');
    $('arm-weapons').innerHTML = D.WEAPONS.map(w => {
      const own = Game.ownsWeapon(w.id), eq = S.weapon === w.id, can = S.gold >= w.cost;
      const tgt = D.CL.filter(c => c.tier === w.tier && c.rar !== 'g').slice(0, 4).map(c => S.best[c.id] ? c.name : '???').join(', ');
      return '<div class="wcard' + (eq ? ' eq' : '') + (own ? ' own' : '') + '"><div class="wimg" style="background-image:url(assets/w/' + w.id + '.jpg)"><span class="tier">Tier ' + w.tier + '</span>' + (w.silver ? '<span class="trait">Silver bolts</span>' : '') + (w.arcane ? '<span class="trait arc">Arcane</span>' : '') + '</div>' +
        '<div class="winfo"><h3>' + w.name + '</h3><p>' + w.desc + '</p>' +
        '<div class="stats"><label>Power</label>' + bar(Math.log(w.dmg / 30) / Math.log(60)) + '<label>Stealth</label>' + bar(1 - w.noise / 1.6) + '<label>Magazine</label>' + bar(w.mag / 5) + '<label>Optics</label>' + bar(w.zoom / 3.1) + '</div>' +
        '<div class="pierce">Pierces hides up to Tier ' + w.tier + (tgt ? ' <i>· e.g. ' + tgt + '</i>' : '') + '</div>' +
        '<div class="wact">' + (eq ? '<button class="btn sm act" disabled>Equipped</button>' : own ? '<button class="btn sm gold" data-equip="' + w.id + '">Equip</button>' :
          '<button class="btn sm gold" data-buyw="' + w.id + '"' + (can ? '' : ' disabled') + '>Buy · ' + fmt(w.cost) + ' gold</button>') + '</div></div></div>';
    }).join('');
    $('arm-gear').innerHTML = D.GEAR.map(g => {
      const own = Game.has(g.id), can = S.gold >= g.cost;
      return '<div class="gcard' + (own ? ' own' : '') + '"><img src="assets/i/' + g.id + '.webp" alt=""><div><b>' + g.name + '</b><p>' + g.desc + '</p>' +
        (own ? '<span class="owned">Owned</span>' : '<button class="btn sm gold" data-buyg="' + g.id + '"' + (can ? '' : ' disabled') + '>' + fmt(g.cost) + ' gold</button>') + '</div></div>';
    }).join('');
    $('arm-relics').innerHTML = D.RELICS.map(r => {
      const own = Game.has(r.id), z = D.ZONES.find(q => q.id === r.zone);
      return '<div class="gcard relic' + (own ? ' own' : ' missing') + '"><img src="assets/i/' + r.id + '.webp" alt=""><div><b>' + (own ? r.name : 'Undiscovered relic') + '</b><p>' + (own ? r.desc : 'Hidden somewhere in ' + z.name + '. Watch for a glint on the ground while hunting there.') + '</p>' + (own ? '<span class="owned">Found</span>' : '') + '</div></div>';
    }).join('');
  }
  function buyWeapon(id) {
    const w = D.W[id]; if (Game.ownsWeapon(id) || S.gold < w.cost) return;
    S.gold -= w.cost; S.weapons.push(id); S.weapon = id; Game.save();
    Snd.play('coin'); Snd.play('reload', { vol: 0.7, delay: 0.25 }); toast(w.name + ' purchased and equipped', 'good'); renderArmory();
  }
  function buyGear(id) {
    const g = D.G[id]; if (Game.has(id) || S.gold < g.cost) return;
    S.gold -= g.cost; S.gear.push(id); Game.save(); Snd.play('coin'); toast(g.name + ' added to your kit', 'good'); renderArmory();
  }

  /* ------------------------------------------------------------ events */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, .pin, .chip, .plaque, .frame[data-ph], .mp[data-cr], [data-close], [data-go]'); if (!t) return;
    Snd.init();
    if (t.id === 'b-continue') { Snd.ui(); fadeTo(() => go('map')); }
    else if (t.id === 'b-new') {
      if (!judge && read(KEY) && !confirm('Start a brand new expedition? Your current progress will be erased.')) return;
      if (!judge) { S = fresh(false); Game.S = S; Game.save(); fogR = {}; fogInit = false; tokPos = null; curZone = 'pines'; }
      Snd.ui(); fadeTo(() => { go('map'); if (!S.tut) howTo(); });
    }
    else if (t.id === 'b-how') { Snd.ui(); howTo(); }
    else if (t.id === 'b-hunt') startHunt();
    else if (t.id === 'b-license') buyLicense();
    else if (t.id === 'b-again') { closeModal(); startHunt(); }
    else if (t.id === 'b-resume') Hunt.pause(false);
    else if (t.id === 'b-leave') Hunt.leave();
    else if (t.id === 'mute') { Snd.setMuted(!Snd.muted); t.classList.toggle('off', Snd.muted); store(PREF, { muted: Snd.muted }); }
    else if (t.dataset.go) go(t.dataset.go);
    else if (t.dataset.close != null) { Snd.ui(); closeModal(); }
    else if (t.dataset.claim) { const a = t.dataset.claim.split(':'); claimWanted(a[0], +a[1]); }
    else if (t.dataset.search) { const a = t.dataset.search.split(':'); searchSite(a[0], +a[1]); }
    else if (t.dataset.site) { const a = t.dataset.site.split(':'); openSite(a[0], +a[1]); }
    else if (t.dataset.zone) { curZone = t.dataset.zone; Snd.ui(); const z = zoneOf(curZone); S.pos = [z.pin[0] - 0.042, z.pin[1] - 0.006]; Game.save(); renderMap(); }
    else if (t.dataset.tab) { lodgeTab = t.dataset.tab; Snd.ui(); renderLodge(); }
    else if (t.dataset.ph) { Snd.ui(); photoCard(t.dataset.ph); }
    else if (t.dataset.cr) { Snd.ui(); creatureCard(t.dataset.cr); }
    else if (t.dataset.equip) { S.weapon = t.dataset.equip; Game.save(); Snd.play('reload', { vol: 0.7 }); renderArmory(); }
    else if (t.dataset.buyw) buyWeapon(t.dataset.buyw);
    else if (t.dataset.buyg) buyGear(t.dataset.buyg);
  });
  $('modal').addEventListener('mousedown', e => { if (e.target.id === 'modal' && !$('modal-box').classList.contains('wide')) closeModal(); });
  $('judge').addEventListener('change', e => { loadSlot(e.target.checked); store(PREF, { muted: Snd.muted, judge: judge }); renderTitle(); toast(judge ? "Judge's Pass on — everything is unlocked" : "Judge's Pass off — back to your own expedition"); });
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !Hunt.active) closeModal();
    if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey) {
      try { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen(); } catch (err) {}
    }
  });
  (function tick() { if (!Hunt.active) Snd.tick(0.016); requestAnimationFrame(tick); })();

  /* ------------------------------------------------------------ boot */
  const pref = read(PREF) || {};
  loadSlot(!!pref.judge);
  if (pref.muted) { Snd.setMuted(true); $('mute').classList.add('off'); }
  renderTitle();
  const first = D.ZONES.slice().reverse().find(z => S.zones.indexOf(z.id) >= 0); if (first && !judge) curZone = first.id;
  window.addEventListener('resize', () => { if (screen === 'map') drawFog(); });
  ['worldmap', 'lodge', 'armory'].forEach(n => { const i = new Image(); i.src = 'assets/ui/' + n + '.jpg'; });
  const kick = () => { Snd.init(); if (screen === 'title') Snd.music('music_title'); window.removeEventListener('pointerdown', kick); };
  window.addEventListener('pointerdown', kick);
})();

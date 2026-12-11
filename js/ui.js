/* LEGENDS OF THE HUNT — save game, screens, shops */
(function () {
  'use strict';
  const Game = (window.Game = {});
  const $ = id => document.getElementById(id);
  const KEY = 'loth_save_v2', JKEY = 'loth_judge_v2', PREF = 'loth_pref_v2';
  const fmt = n => Math.round(n).toLocaleString();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let S = null, judge = false, curZone = 'pines', lodgeTab = 'legends', screen = 'title';

  /* ------------------------------------------------------------ save */
  function fresh(j) {
    const s = { v: 2, gold: 0, renown: 0, weapons: ['22'], weapon: '22', gear: [], relics: [], zones: ['pines'], best: {}, uniq: {},
      hunts: {}, pityU: {}, pityR: {}, tut: 0, judge: !!j, stats: { shots: 0, hits: 0, earned: 0, hunts: 0 } };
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
    Game.S = S;
  }
  Game.has = id => S.gear.indexOf(id) >= 0 || S.relics.indexOf(id) >= 0;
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
      '<div><b>Look</b><span>Move the mouse. Push it to the screen edges (or use A / D) to pan across the hunting ground.</span></div>' +
      '<div><b>Scope</b><span>Right-click or Space raises your scope; the mouse wheel zooms it. Hold Shift to hold your breath and steady the crosshair.</span></div>' +
      '<div><b>Fire</b><span>Left-click. Head shots are critical hits: more damage, more gold. R reloads, 1–6 swaps weapons.</span></div>' +
      '<div><b>Know your quarry</b><span><i style="color:#b9b29c">Common game</i> pays a little gold but earns <u>no</u> Mythic Renown. <i style="color:#5fd08a">Uncommon</i>, <i style="color:#55aaff">Rare</i> and <i style="color:#c98bff">Legendary</i> creatures build your renown and unlock new lands.</span></div>' +
      '<div><b>One of a Kind</b><span>Each land hides a single <i style="color:#ffcf40">one-of-a-kind</i> legend. There is only one in the whole world — bag it for an enormous bounty and a golden plaque in your Lodge.</span></div>' +
      '<div><b>Upgrade</b><span>Tougher hides need heavier weapons from the Armory. Relics that glint on the ground unlock the creatures nothing else can touch.</span></div>' +
      '<div><b>Careful</b><span>Aggressive beasts charge when provoked. Drop them before they reach you or lose precious daylight.</span></div>' +
      '</div><div class="m-btns"><button class="btn gold" data-close>Got it</button></div>', 'narrow');
  }

  /* ------------------------------------------------------------ world map */
  function zoneState(z) {
    if (S.zones.indexOf(z.id) >= 0) return 'open';
    return S.renown >= z.need ? 'ready' : 'locked';
  }
  function renderMap() {
    topbar('topbar-map', 'World Map');
    let h = '<img class="map-img" src="assets/ui/worldmap.jpg" alt="World map" draggable="false">';
    D.ZONES.forEach(z => {
      const stt = zoneState(z), found = z.list.filter(c => S.best[c.id]).length, done = found === z.list.length;
      const uq = z.unique && S.uniq[z.unique.id];
      h += '<button class="pin ' + stt + (z.id === curZone ? ' sel' : '') + (done ? ' done' : '') + '" data-zone="' + z.id + '" style="left:' + z.pin[0] * 100 + '%;top:' + z.pin[1] * 100 + '%">' +
        '<span class="med">' + (stt === 'open' ? z.n : stt === 'ready' ? '!' : '<i class="lock"></i>') + '</span>' +
        '<span class="lbl">' + z.name + (uq ? ' <em>★</em>' : '') + '<small>' + (stt === 'open' ? found + '/' + z.list.length + ' species' : stt === 'ready' ? 'License available' : fmt(z.need) + ' renown') + '</small></span></button>';
    });
    $('map-inner').innerHTML = h;
    renderZonePanel();
  }
  function chip(c) {
    const known = !!S.best[c.id], R = D.RAR[c.rar], lock = c.req && !Game.has(c.req);
    return '<div class="chip r-' + c.rar + (known ? ' known' : '') + '" title="' + esc(known ? c.name + ' — ' + R.name : '??? — ' + R.name + (lock ? ' (requires ' + D.R[c.req].name + ')' : '')) + '" data-cr="' + c.id + '">' +
      '<img src="assets/c/' + c.id + '.webp" alt="" loading="lazy">' + (lock && !known ? '<i class="lock"></i>' : '') + (c.rar === 'x' ? '<b>★</b>' : '') + '</div>';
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
      else ul = '<div class="uq live"><b>★ One of a Kind</b>' + (S.best[u.id] ? u.name : 'A creature that exists only once') + ' roams here. Bounty: <span class="g">' + fmt(u.gold) + '+ gold</span>. Every hunt raises the odds of a sighting.</div>';
    }
    const rel = D.R[z.relic], hasRel = Game.has(z.relic);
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
      ul +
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
    const before = Game.rank(S.renown - res.ren), after = Game.rank();
    Game.save();
    show('map'); renderMap();
    const myth = res.bag.filter(b => D.C[b.id].rar !== 'g'), game = res.bag.length - myth.length;
    let cards = res.bag.slice().sort((a, b) => 'gurlx'.indexOf(D.C[b.id].rar) - 'gurlx'.indexOf(D.C[a.id].rar) || b.gold - a.gold).map(b => {
      const c = D.C[b.id], R = D.RAR[c.rar];
      return '<div class="rc r-' + c.rar + '"><div class="rimg"><img src="assets/c/' + c.id + '.webp" alt=""></div><div class="rn" style="color:' + R.color + '">' + c.name + '</div>' +
        '<div class="rs">' + R.short + ' · score ' + b.score + '</div><div class="rg">+' + fmt(b.gold) + 'g' + (b.ren ? ' · +' + fmt(b.ren) + '★' : '') + '</div>' +
        '<div class="tags">' + (b.first ? '<em class="new">NEW</em>' : '') + (b.crit ? '<em class="crit">CRIT</em>' : '') + (b.record ? '<em class="rec">RECORD</em>' : '') + '</div></div>';
    }).join('');
    if (!cards) cards = '<div class="empty">You came back empty-handed. The creatures of ' + z.name + ' live to be rumoured another day.</div>';
    let notes = '';
    if (after.i > before.i) { notes += '<div class="note rankup"><b>Promoted!</b> You are now a <u>' + after.name + '</u>.</div>'; setTimeout(() => Snd.play('unlock', { vol: 0.9 }), 500); }
    if (res.relic) notes += '<div class="note relic"><img src="assets/i/' + res.relic + '.webp" alt=""><div><b>Relic found — ' + D.R[res.relic].name + '</b>' + D.R[res.relic].desc + '</div></div>';
    if (res.uniqueSeen && u && !S.uniq[u.id]) notes += '<div class="note warn"><b>It got away.</b> The one-of-a-kind creature of ' + z.name + ' slipped back into legend… for now.</div>';
    if (game && !myth.length) notes += '<div class="note"><b>Only common game today.</b> Gold in your pocket, but no Mythic Renown — only creatures of legend count toward your rank.</div>';
    D.ZONES.forEach(q => { if (S.zones.indexOf(q.id) < 0 && S.renown >= q.need && S.renown - res.ren < q.need) notes += '<div class="note good"><b>New land!</b> Your renown now qualifies you for a <u>' + q.name + '</u> hunting license.</div>'; });
    const nextW = D.WEAPONS.find(w2 => !Game.ownsWeapon(w2.id));
    if (nextW && S.gold >= nextW.cost) notes += '<div class="note good"><b>Armory:</b> you can afford the <u>' + nextW.name + '</u>.</div>';
    const acc = res.shots ? Math.round(res.hits / res.shots * 100) : 0;
    modal('<div class="res-head"><small>Back at camp</small><h2>' + z.name + '</h2></div>' +
      '<div class="res-tot"><div><span class="coin"></span><b>' + fmt(res.gold) + '</b><small>gold earned</small></div>' +
      '<div><span class="star"></span><b>' + fmt(res.ren) + '</b><small>mythic renown</small></div>' +
      '<div><b>' + myth.length + '</b><small>mythical trophies</small></div>' +
      '<div><b>' + game + '</b><small>common game<br>(no renown)</small></div>' +
      '<div><b>' + acc + '%</b><small>accuracy</small></div></div>' +
      notes + '<div class="res-cards">' + cards + '</div>' +
      '<div class="m-btns"><button class="btn gold" id="b-again">Hunt Again</button><button class="btn" data-close>World Map</button><button class="btn" data-go="lodge">Trophy Lodge</button><button class="btn" data-go="armory">Armory</button></div>', 'wide');
    Snd.play('page', { vol: 0.7 });
  };

  /* ------------------------------------------------------------ trophy lodge */
  function plaque(c, big) {
    const b = S.best[c.id], R = D.RAR[c.rar];
    return '<div class="plaque r-' + c.rar + (b ? ' known' : '') + (big ? ' big' : '') + '" data-cr="' + c.id + '">' +
      '<div class="wood"><img src="assets/c/' + c.id + '.webp" alt="" loading="lazy"></div>' +
      '<div class="brass"><b>' + (b ? c.name : '? ? ?') + '</b><small>' + (b ? (c.rar === 'x' ? 'The only one' : '×' + b.k + ' · best ' + b.s) : R.name) + '</small></div></div>';
  }
  function renderLodge() {
    topbar('topbar-lodge', 'Trophy Lodge');
    const c = counts();
    $('lodge-stats').innerHTML =
      '<div class="ls x"><b>' + c.u + '<i>/' + D.UNIQUE_TOTAL + '</i></b><span>One-of-a-Kind legends</span></div>' +
      '<div class="ls"><b>' + c.m + '<i>/' + D.MYTHIC_TOTAL + '</i></b><span>Mythical species</span></div>' +
      '<div class="ls g"><b>' + c.g + '<i>/' + D.GAME_TOTAL + '</i></b><span>Common game <em>(does not count toward rank)</em></span></div>' +
      '<div class="ls"><b>' + fmt(S.stats.earned) + '</b><span>Lifetime gold</span></div>' +
      '<div class="ls"><b>' + (S.stats.shots ? Math.round(S.stats.hits / S.stats.shots * 100) : 0) + '%</b><span>Career accuracy</span></div>';
    let t = '<button class="tab' + (lodgeTab === 'legends' ? ' on' : '') + '" data-tab="legends">★ Hall of Legends</button>';
    D.ZONES.forEach(z => { const f = z.list.filter(q => S.best[q.id]).length; t += '<button class="tab' + (lodgeTab === z.id ? ' on' : '') + '" data-tab="' + z.id + '">' + z.name + ' <i>' + f + '/' + z.list.length + '</i></button>'; });
    $('lodge-tabs').innerHTML = t;
    let h = '';
    if (lodgeTab === 'legends') {
      h += '<div class="hall-title">The Nine — each exists only once in all the world</div><div class="hall">' + D.CL.filter(q => q.rar === 'x').map(q => plaque(q, true)).join('') + '</div>' +
        '<div class="hall-title sub">Legendary trophies</div><div class="hall">' + D.CL.filter(q => q.rar === 'l').map(q => plaque(q)).join('') + '</div>';
    } else {
      const z = D.ZONES.find(q => q.id === lodgeTab);
      const myth = z.list.filter(q => q.rar !== 'g').sort((a, b) => 'urlx'.indexOf(b.rar) - 'urlx'.indexOf(a.rar));
      h += '<div class="hall-title">' + z.name + ' — creatures of legend</div><div class="hall">' + myth.map(q => plaque(q, q.rar === 'x')).join('') + '</div>' +
        '<div class="hall-title sub">Common game <em>— pays gold, earns no renown</em></div><div class="hall">' + z.list.filter(q => q.rar === 'g').map(q => plaque(q)).join('') + '</div>';
    }
    $('lodge-grid').innerHTML = h; $('lodge-grid').scrollTop = 0;
  }
  function creatureCard(id) {
    const c = D.C[id], b = S.best[id], R = D.RAR[c.rar], z = D.ZONES.find(q => q.id === c.zone);
    if (!b) {
      modal('<div class="cc unknown"><div class="cc-img wood"><img src="assets/c/' + id + '.webp" alt=""></div><div class="cc-txt"><small style="color:' + R.color + '">' + R.name + '</small><h2>? ? ?</h2>' +
        '<p>An undiscovered species of <b>' + z.name + '</b>. Bring one home to learn its name.</p>' +
        '<ul><li>Hide: <b>Tier ' + c.tier + '</b> — needs the ' + D.WEAPONS[c.tier - 1].name + ' or better</li>' +
        (c.req ? '<li>Will not appear without <b>' + D.R[c.req].name + '</b></li>' : '') + (c.spirit ? '<li>A spirit — ordinary rounds pass through</li>' : '') + (c.were ? '<li>Regenerates from anything but silver</li>' : '') + '</ul>' +
        '<div class="m-btns"><button class="btn gold" data-close>Close</button></div></div></div>', 'card');
      return;
    }
    modal('<div class="cc r-' + c.rar + '"><div class="cc-img wood"><img src="assets/c/' + id + '.webp" alt=""></div><div class="cc-txt"><small style="color:' + R.color + '">' + R.name + ' · ' + z.name + '</small><h2>' + c.name + '</h2>' +
      '<p class="lore">“' + c.lore + '”</p>' +
      '<div class="cc-stats"><div><b>' + (c.rar === 'x' ? '1 of 1' : '×' + b.k) + '</b><small>taken</small></div><div><b>' + b.s + '</b><small>best trophy score</small></div><div><b>' + fmt(c.gold) + '</b><small>base bounty</small></div><div><b>Tier ' + c.tier + '</b><small>hide</small></div></div>' +
      (c.rar === 'g' ? '<p class="fine">Common game. Good eating, but it does not count toward Mythic Renown.</p>' : c.rar === 'x' ? '<p class="fine gold">One of a kind. There will never be another.</p>' : '<p class="fine">Earns ' + R.renown + ' Mythic Renown per trophy.</p>') +
      '<div class="m-btns"><button class="btn gold" data-close>Close</button></div></div></div>', 'card');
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
    const t = e.target.closest('button, .pin, .chip, .plaque, [data-close], [data-go]'); if (!t) return;
    Snd.init();
    if (t.id === 'b-continue') { Snd.ui(); fadeTo(() => go('map')); }
    else if (t.id === 'b-new') {
      if (!judge && read(KEY) && !confirm('Start a brand new expedition? Your current progress will be erased.')) return;
      if (!judge) { S = fresh(false); Game.S = S; Game.save(); }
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
    else if (t.dataset.zone) { curZone = t.dataset.zone; Snd.ui(); renderMap(); }
    else if (t.dataset.tab) { lodgeTab = t.dataset.tab; Snd.ui(); renderLodge(); }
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
  ['worldmap', 'lodge', 'armory'].forEach(n => { const i = new Image(); i.src = 'assets/ui/' + n + '.jpg'; });
  const kick = () => { Snd.init(); if (screen === 'title') Snd.music('music_title'); window.removeEventListener('pointerdown', kick); };
  window.addEventListener('pointerdown', kick);
})();

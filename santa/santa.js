/* 7 Dec 2026 (Emmanuel: "Secret Santa, LOWiSPIKE Edition"): family Secret Santa.
   - santa/?in=1        Circle's Christmas tab: your events, create one, share the link.
   - santa/?e=TOKEN     the shared link: tap your name, add up to 3 wishes (only ONE is chosen), wait, then see who YOU gift.
   No sign-in for family. Server: supabase/tx/santa_20261207.sql (santa_* functions; admin actions need the admin key or the creator).
   Saved on the server and on this phone (localStorage), so closing the browser keeps everything and reopens your name. */
(function () {
  'use strict';
  const SB = 'https://vnfwmifmsfecascwaody.supabase.co', PK = 'sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd';
  const D = document, W = window, Q = new URLSearchParams(location.search);
  const IN = Q.get('in') === '1';
  if (IN) { D.body.classList.add('in'); D.documentElement.classList.add('in'); }
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }, del(k) { try { localStorage.removeItem(k); } catch (e) { } } };
  let lang = (Q.get('lang') || (function () { try { return (localStorage.getItem('lowispike.lang') || '').replace(/"/g, ''); } catch (e) { return ''; } })() || navigator.language || 'en').slice(0, 2).toLowerCase();
  if (lang !== 'de') lang = 'en';
  D.documentElement.lang = lang;
  const S = {
    title: ['Secret Santa', 'Wichteln'], ed: ['LOWiSPIKE Edition', 'LOWiSPIKE Edition'],
    rule1: ['Only ONE gift.', 'Nur EIN Geschenk.'],
    rule2: ['You gift only your one person, not more, not less. No gifts for everyone. If you give more, don\'t be surprised if you don\'t get more.', 'Du beschenkst nur deine eine Person, nicht mehr, nicht weniger. Keine Geschenke für alle. Wenn du mehr gibst, wundere dich nicht, wenn du nicht mehr bekommst.'],
    tapName: ['Tap your name', 'Tippe auf deinen Namen'], done: ['done', 'fertig'],
    yourWishes: ['Your wishes', 'Deine Wünsche'],
    oneOf3: ['You get only ONE of these 3', 'Du bekommst nur EINS von diesen 3'],
    wish: ['What do you wish for?', 'Was wünschst du dir?'], link: ['Link (Amazon …), optional', 'Link (Amazon …), freiwillig'], note: ['Note: size, colour …, optional', 'Notiz: Größe, Farbe …, freiwillig'],
    save: ['Save my wishes', 'Wünsche speichern'], saved: ['Saved! Thank you', 'Gespeichert! Danke'], back: ['‹ Back', '‹ Zurück'],
    notMe: ['Not me? Pick another name', 'Nicht ich? Anderen Namen wählen'],
    needOne: ['Write at least one wish', 'Schreib mindestens einen Wunsch'],
    claimed: ['This name is already open on another phone. Ask the organiser to unlock it.', 'Dieser Name ist schon auf einem anderen Handy offen. Frag den Organisator, ihn freizugeben.'],
    newEv: ['New family Secret Santa', 'Neues Familien-Wichteln'], yourEv: ['Your events', 'Deine Events'],
    evName: ['Name of the event', 'Name des Events'], evDef: ['Our family Secret Santa', 'Unser Familien-Wichteln'],
    people: ['Who joins? Name and age', 'Wer macht mit? Name und Alter'], name: ['Name', 'Name'], age: ['Age', 'Alter'],
    addP: ['+ Person', '+ Person'], cap: ['Most a gift may cost (€)', 'Höchstens pro Geschenk (€)'], create: ['Create', 'Erstellen'],
    min3: ['At least 3 people, each with a name', 'Mindestens 3 Personen, jede mit Namen'],
    share: ['Send the link on WhatsApp', 'Link per WhatsApp senden'], copy: ['Share or copy the link', 'Link teilen oder kopieren'], copied: ['Link copied', 'Link kopiert'],
    shareTxt: ['🎅 Our family Secret Santa! Tap your name and add your wishes. Only ONE gift each:', '🎅 Unser Familien-Wichteln! Tippe auf deinen Namen und trag deine Wünsche ein. Nur EIN Geschenk pro Person:'],
    admin: ['Organiser', 'Organisator'], ofDone: ['{a} of {b} done', '{a} von {b} fertig'],
    allDone: ['🎉 Everyone is done!', '🎉 Alle sind fertig!'],
    draw: ['Zufallsgenerator: draw names', 'Zufallsgenerator: Namen ziehen'], drawQ: ['Draw now? The secret is revealed in 6 hours. Names and wishes are then locked.', 'Jetzt ziehen? In 6 Stunden wird es verraten. Namen und Wünsche sind dann fest.'],
    drawAny: ['Draw anyway (not everyone is done)', 'Trotzdem ziehen (noch nicht alle fertig)'],
    undraw: ['Undo the draw', 'Ziehung rückgängig'], unlock: ['Unlock', 'Freigeben'], unlockQ: ['Unlock {n}? Then {n} can open their name on a new phone.', '{n} freigeben? Dann kann {n} den Namen auf einem neuen Handy öffnen.'],
    removeQ: ['Remove {n}?', '{n} entfernen?'], setCap: ['Save', 'Speichern'],
    wait: ['The secret comes in', 'Das Geheimnis kommt in'], remind: ['🔔 Remind me', '🔔 Erinner mich'],
    tapBox: ['Tap the present!', 'Tippe auf das Geschenk!'], youGift: ['You gift', 'Du beschenkst'],
    upTo: ['Spend up to €{n}', 'Gib bis zu {n} € aus'], kid: ['€0: make or draw something, or ask your parent', '0 €: bastle oder male etwas, oder frag deine Eltern'],
    theirW: ['Their wishes: pick ONE', 'Die Wünsche: such EINEN aus'], noW: ['No wishes. Surprise them!', 'Keine Wünsche. Überrasch sie!'],
    secret: ['Shh! Keep it secret 🤫', 'Psst! Geheim halten 🤫'], revealed: ['🎁 Your Secret Santa is here!', '🎁 Dein Wichtel ist da!'],
    yrs: ['years', 'Jahre'], err: ['No connection. Try again.', 'Keine Verbindung. Nochmal versuchen.'], noEv: ['This link is not valid.', 'Dieser Link ist nicht gültig.'],
    openNm: ['Open', 'Öffnen'], waitNm: ['Waiting for the draw', 'Warten auf die Ziehung'],
    /* 11 Dec 2026: PINs, reveal now, organise pairs */
    pinAsk: ['Type your 4-digit PIN', 'Gib deine 4-stellige PIN ein'], pinHelp: ['The organiser sent it to you with the link.', 'Der Organisator hat sie dir mit dem Link geschickt.'],
    pinGo: ['Open', 'Öffnen'], pinBad: ['Wrong PIN. Try again.', 'Falsche PIN. Nochmal versuchen.'], pinLock: ['Too many tries. Wait 15 minutes or ask the organiser.', 'Zu viele Versuche. Warte 15 Minuten oder frag den Organisator.'],
    revealNow: ['Reveal now (skip the timer)', 'Jetzt verraten (Timer überspringen)'], revealNowQ: ['Reveal now? Everyone can then see who they gift.', 'Jetzt verraten? Dann sieht jeder, wen er beschenkt.'],
    pinsBtn: ['PINs for everyone', 'PINs für alle'], pinsHint: ['Send each person the link with their own PIN. Only you see this.', 'Schick jeder Person den Link mit ihrer eigenen PIN. Nur du siehst das.'],
    pairsBtn: ['Organise pairs (secret)', 'Paare ordnen (geheim)'], pairsHint: ['Only you see this. Change who someone gifts; the two are swapped so everyone still gives one and gets one.', 'Nur du siehst das. Ändere, wen jemand beschenkt; die zwei werden getauscht, damit jeder eins gibt und eins bekommt.'],
    pairsSave: ['Save pairs', 'Paare speichern'], pairsSaved: ['Pairs saved', 'Paare gespeichert'], pairsBad: ['Nobody may gift themselves. Change one more.', 'Niemand darf sich selbst beschenken. Ändere noch eins.'],
    /* 22 Dec 2026 (Emmanuel: "open it so it's no password so I can check what everyone's gift was"): the organiser's overview, no PIN */
    allBtn: ['See everything: who gives to whom', 'Alles sehen: wer wen beschenkt'], allHint: ['Only you see this. No PIN needed.', 'Nur du siehst das. Keine PIN nötig.'],
    allWait: ['The names are not drawn yet. These are the wishes so far.', 'Die Namen sind noch nicht gezogen. Das sind die Wünsche bis jetzt.'],
    gives: ['gives to', 'beschenkt'], wantsL: ['wishes for', 'wünscht sich'], noWy: ['No wishes written', 'Keine Wünsche eingetragen'],
    hide: ['Hide', 'Verbergen'], pinReset: ['New PIN', 'Neue PIN'], pinResetQ: ['Give {n} a new PIN? The old one stops working.', '{n} eine neue PIN geben? Die alte geht dann nicht mehr.'],
    pinMsg: ['🎅 {n}, here is our family Secret Santa: {u}\nTap your name. Your secret PIN: {p}\nDon\'t tell anyone!', '🎅 {n}, hier ist unser Familien-Wichteln: {u}\nTippe auf deinen Namen. Deine geheime PIN: {p}\nVerrate sie niemandem!']
  };
  const L = lang === 'de' ? 1 : 0;
  const t = (k, o) => { let s = (S[k] || [k, k])[L]; if (o) for (const x in o) s = s.split('{' + x + '}').join(o[x]); return s; };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const $ = s => D.querySelector(s);
  const app = $('#app');

  function authToken() {
    try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i) || ''; if (k === 'lowi.auth' || /^sb-.*-auth-token$/.test(k)) { const v = JSON.parse(localStorage.getItem(k)); const s = v && (v.access_token ? v : v.currentSession); if (s && s.access_token && (!s.expires_at || s.expires_at * 1000 > Date.now())) return s.access_token; } } } catch (e) { }
    return '';
  }
  async function rpc(fn, args) {
    const tok = authToken() || PK;
    const r = await fetch(SB + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: PK, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}) });
    const j = await r.json().catch(() => null);
    if (!r.ok) { const m = (j && j.message) || 'error'; const e = new Error(m); e.santa = m.replace(/^santa: /, ''); throw e; }
    return j;
  }
  function toast(s) { const d = D.createElement('div'); d.className = 'toast'; d.textContent = s; D.body.appendChild(d); setTimeout(() => d.remove(), 2600); }

  /* cartoon family avatars: warm brown skin tones, Santa hats, puffs for kids */
  function hash(s) { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }
  function avatar(name, age) {
    const h = hash(name), skin = ['#6f4a32', '#5b3a29', '#8a5a3b', '#4a2e1e', '#7a4e2f'][h % 5], shirt = ['#1f8a4c', '#c8102e', '#2f6fd6', '#e0861b'][(h >> 3) % 4], hair = '#1a1110';
    const kid = age < 12, hairEl = kid ? '<circle cx="25" cy="44" r="11" fill="' + hair + '"/><circle cx="75" cy="44" r="11" fill="' + hair + '"/>' : (h % 2 ? '<circle cx="50" cy="46" r="29" fill="' + hair + '"/>' : '<ellipse cx="50" cy="44" rx="27" ry="22" fill="' + hair + '"/>');
    const hr = kid ? 22 : 25, cy = kid ? 60 : 58;
    return '<svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="108" r="' + (kid ? 28 : 36) + '" fill="' + shirt + '"/>' + hairEl +
      '<circle cx="50" cy="' + cy + '" r="' + hr + '" fill="' + skin + '"/><circle cx="41" cy="' + (cy - 2) + '" r="3.4" fill="#120a08"/><circle cx="59" cy="' + (cy - 2) + '" r="3.4" fill="#120a08"/>' +
      '<circle cx="42" cy="' + (cy - 3) + '" r="1.1" fill="#fff"/><circle cx="60" cy="' + (cy - 3) + '" r="1.1" fill="#fff"/><circle cx="35" cy="' + (cy + 6) + '" r="3.5" fill="#ff7a8a" opacity=".45"/><circle cx="65" cy="' + (cy + 6) + '" r="3.5" fill="#ff7a8a" opacity=".45"/>' +
      '<path d="M41 ' + (cy + 8) + ' Q50 ' + (cy + 16) + ' 59 ' + (cy + 8) + '" stroke="#120a08" stroke-width="3" fill="#fff" stroke-linecap="round"/>' +
      '<path d="M26 ' + (cy - hr + 8) + ' Q48 ' + (cy - hr - 30) + ' 84 ' + (cy - hr - 6) + ' L74 ' + (cy - hr + 8) + ' Z" fill="#c8102e"/><rect x="23" y="' + (cy - hr + 3) + '" width="54" height="10" rx="5" fill="#fff"/><circle cx="85" cy="' + (cy - hr - 6) + '" r="6" fill="#fff"/></svg>';
  }
  function rule(extra) { return '<div class="rule"><span class="gifts">🎁</span><span class="big">' + esc(t('rule1')) + '</span><small>' + esc(t('rule2')) + '</small>' + (extra || '') + '</div>'; }
  function head() { return '<h1>🎅 ' + esc(t('title')) + '<small>' + esc(t('ed')) + '</small></h1>'; }
  function linkOf(T) { const base = location.href.split('?')[0].split('#')[0].replace(/[^/]*$/, ''); return base + '?e=' + T; }
  function shareBtns(T) {
    const url = linkOf(T), txt = t('shareTxt') + ' ' + url;
    return '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/?text=' + encodeURIComponent(txt) + '"><span class="ic">💬</span>' + esc(t('share')) + '</a>' +
      '<button type="button" class="btn ghost" data-a="copy" data-u="' + esc(url) + '">🔗 ' + esc(t('copy')) + '</button>';
  }

  /* ---------- Misty, the guide: tap to hear this step in simple words (free on-device voice) ---------- */
  let step = 'home';
  const SAY = {
    home: ['Hi! I am Misty. Tap the big button to start a Secret Santa for your family. Then send the link on WhatsApp.', 'Hallo! Ich bin Misty. Tippe auf den großen Knopf, um ein Wichteln für deine Familie zu starten. Dann schick den Link per WhatsApp.'],
    create: ['Write each person\'s name and age. Then tap Create.', 'Schreib von jeder Person den Namen und das Alter. Dann tippe auf Erstellen.'],
    grid: ['Find your picture with your name and tap it. ', 'Such dein Bild mit deinem Namen und tippe darauf. '],
    wish: ['Write up to three wishes. But listen: you only get ONE of them. Then tap the green button to save.', 'Schreib bis zu drei Wünsche. Aber hör zu: Du bekommst nur EINEN davon. Dann tippe auf den grünen Knopf zum Speichern.'],
    wait: ['The names are drawn. When the clock reaches zero, you see who you give a present to. ', 'Die Namen sind gezogen. Wenn die Uhr auf null ist, siehst du, wen du beschenkst. '],
    box: ['Tap the present to see who you give a gift to!', 'Tippe auf das Geschenk, dann siehst du, wen du beschenkst!'],
    reveal: ['This is your one person. Pick ONE of their wishes. Keep it a secret! ', 'Das ist deine eine Person. Such EINEN Wunsch aus. Psst, es bleibt geheim! ']
  };
  const RULE_SAY = ['Only one gift. You give a present to just your one person. Not more, not less.', 'Nur ein Geschenk. Du beschenkst nur deine eine Person. Nicht mehr, nicht weniger.'];
  const misty = $('#misty');
  function speak() {
    const ss = W.speechSynthesis; if (!ss) return;
    if (ss.speaking) { ss.cancel(); misty.classList.remove('talk'); return; }
    let txt = (SAY[step] || SAY.home)[L]; if (step === 'grid' || step === 'wait' || step === 'reveal') txt += RULE_SAY[L];
    const u = new SpeechSynthesisUtterance(txt); u.lang = L ? 'de-DE' : 'en-US'; u.rate = 0.9;
    try { const v = ss.getVoices().find(v => v.lang && v.lang.toLowerCase().startsWith(L ? 'de' : 'en') && v.localService); if (v) u.voice = v; } catch (e) { }
    u.onend = u.onerror = () => misty.classList.remove('talk');
    misty.classList.add('talk'); ss.speak(u);
  }
  misty.addEventListener('click', speak);

  /* ---------- snow ---------- */
  (function snow() { const s = $('#snow'); if (!s || (W.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return; for (let i = 0; i < 26; i++) { const f = D.createElement('i'); f.textContent = i % 3 ? '•' : '❄'; f.style.left = Math.random() * 100 + '%'; f.style.fontSize = (8 + Math.random() * 14) + 'px'; f.style.animationDuration = (7 + Math.random() * 9) + 's'; f.style.animationDelay = (-Math.random() * 12) + 's'; s.appendChild(f); } })();

  /* ---------- organiser home (Circle → Christmas) ---------- */
  const mine = () => LS.get('santa.events', []);
  function remember(ev) { const a = mine().filter(x => x.token !== ev.token); a.unshift(ev); LS.set('santa.events', a.slice(0, 20)); }
  async function home() {
    step = 'home';
    let evs = mine();
    app.innerHTML = head() + '<button type="button" class="btn red" data-a="new"><span class="ic">🎄</span>' + esc(t('newEv')) + '</button><div id="evs"></div>';
    try { if (authToken()) { const srv = await rpc('santa_mine', {}); (srv || []).forEach(remember); evs = mine(); } } catch (e) { }
    if (!evs.length) return;
    const box = $('#evs'); box.innerHTML = '<h2>' + esc(t('yourEv')) + '</h2>';
    let badge = 0;
    for (const ev of evs) {
      const row = D.createElement('div'); row.className = 'panel'; box.appendChild(row);
      row.innerHTML = '<div class="ev"><b>' + esc(ev.title) + '</b><span class="badge">…</span></div><button type="button" class="btn gold" data-a="open" data-t="' + esc(ev.token) + '">' + esc(t('openNm')) + '</button>';
      try {
        const s = await rpc('santa_state', { p_token: ev.token, p_admin: ev.admin_key });
        const n = s.people.length, d = s.people.filter(p => p.done).length, all = d === n && !s.draw_at;
        if (all) badge++;
        row.querySelector('.badge').textContent = s.revealed ? '🎁' : s.draw_at ? '⏳' : all ? t('allDone') : t('ofDone', { a: d, b: n });
      } catch (e) { row.querySelector('.badge').textContent = '?'; }
    }
    LS.set('santa.badge', badge);
  }
  function create() {
    step = 'create';
    const rows = [0, 1, 2].map(() => personRow('', '')).join('');
    app.innerHTML = '<button type="button" class="back" data-a="home">' + esc(t('back')) + '</button>' + head() +
      '<div class="panel"><label>' + esc(t('evName')) + '</label><input id="cTitle" maxlength="60" value="' + esc(t('evDef')) + '">' +
      '<h2>👨‍👩‍👧‍👦 ' + esc(t('people')) + '</h2><div id="cRows">' + rows + '</div><button type="button" class="btn ghost" data-a="addrow">' + esc(t('addP')) + '</button>' +
      '<label>' + esc(t('cap')) + '</label><input id="cCap" type="number" inputmode="numeric" min="0" max="1000" value="50"></div>' +
      rule() + '<p class="err" id="cErr"></p><button type="button" class="btn red" data-a="docreate"><span class="ic">✨</span>' + esc(t('create')) + '</button>';
  }
  function personRow(n, a) { return '<div class="row" style="margin:8px 0"><input class="pn" maxlength="40" placeholder="' + esc(t('name')) + '" value="' + esc(n) + '"><input class="age pa" type="number" inputmode="numeric" min="0" max="120" placeholder="' + esc(t('age')) + '" value="' + esc(a) + '"><button type="button" class="x" data-a="delrow" aria-label="x">✕</button></div>'; }
  async function doCreate(btn) {
    const people = [...D.querySelectorAll('#cRows .row')].map(r => ({ name: r.querySelector('.pn').value.trim(), age: parseInt(r.querySelector('.pa').value, 10) })).filter(p => p.name).map(p => ({ name: p.name, age: isNaN(p.age) ? 30 : p.age }));
    if (people.length < 3) { $('#cErr').textContent = t('min3'); return; }
    btn.disabled = true;
    try {
      const title = $('#cTitle').value.trim() || t('evDef');
      const r = await rpc('santa_create', { p_title: title, p_cap: parseInt($('#cCap').value, 10) || 50, p_people: people });
      remember({ token: r.token, admin_key: r.admin_key, title });
      go(r.token);
    } catch (e) { $('#cErr').textContent = e.santa && /3 to 40/.test(e.santa) ? t('min3') : t('err'); btn.disabled = false; }
  }

  /* ---------- the event ---------- */
  let T = Q.get('e') || '', ST = null, view = '', tick = 0, poll = 0, autoOpened = false;
  const keys = () => LS.get('santa.keys.' + T, {});
  const pins = () => LS.get('santa.pins.' + T, {});
  function setPin(pid, v) { const a = pins(); if (v) a[pid] = v; else delete a[pid]; LS.set('santa.pins.' + T, a); }
  let secOpen = '', secData = null;
  const adminKey = () => { const e = mine().find(x => x.token === T); return e ? e.admin_key : null; };
  function go(tok) { T = tok; autoOpened = true; view = 'grid'; try { history.replaceState(null, '', location.pathname + '?' + (IN ? 'in=1&' : '') + 'e=' + tok); } catch (e) { } load(); }
  async function load(pid) {
    const last = pid || LS.get('santa.last.' + T, null), k = last ? keys()[last] : null, pn = last ? pins()[last] : null;
    /* 22 Dec 2026: signed in to the app and not the organiser on this phone yet? Ask once for the events that are yours (santa_mine) */
    /* 23 Dec 2026: the organiser's private link (?k=secret): the server gives the organiser key for this event, this phone keeps it,
       and the secret leaves the address bar */
    if (Q.get('k') && !load.unlocked) { load.unlocked = true; try { if (!adminKey()) remember(await rpc('santa_unlock', { p_token: T, p_key: Q.get('k') })); } catch (e) { }
      try { const u = new URL(location.href); u.searchParams.delete('k'); history.replaceState(null, '', u.pathname + u.search); } catch (e) { } }
    if (!adminKey() && !load.asked && authToken()) { load.asked = true; try { ((await rpc('santa_mine', {})) || []).forEach(remember); } catch (e) { } }
    try { ST = await rpc('santa_state', { p_token: T, p_person: last, p_key: k || null, p_admin: adminKey(), p_pin: pn || null }); if (pn && (ST.pin_bad || ST.pin_locked)) setPin(last, null); ST._t0 = Date.now(); ST._off = new Date(ST.now).getTime() - Date.now(); }
    catch (e) { app.innerHTML = head() + '<p class="err">' + esc(e.santa === 'no event' ? t('noEv') : t('err')) + '</p><button type="button" class="btn" data-a="reload">↻</button>'; return; }
    if (ST.admin && ST.admin_key && !adminKey()) remember({ token: T, admin_key: ST.admin_key, title: ST.title });
    if (ST.admin) { const n = ST.people.length, d = ST.people.filter(p => p.done).length; const b = LS.get('santa.badge', 0); if (d === n && !ST.draw_at && !b) LS.set('santa.badge', 1); if ((d !== n || ST.draw_at) && b) LS.set('santa.badge', 0); }
    render();
  }
  const mineId = () => { const last = LS.get('santa.last.' + T, null); return last && (keys()[last] || pins()[last]) ? last : null; };
  function render() {
    clearInterval(tick); clearTimeout(poll);
    const S0 = ST; if (!S0) return;
    if (S0.revealed) return revealView();
    if (!S0.draw_at && !autoOpened && mineId() && S0.me) { autoOpened = true; return wishView(mineId()); }
    autoOpened = true;
    if (view === 'wish' && S0.me && !S0.draw_at) return wishView(S0.me.id);
    gridView();
    const again = () => { poll = setTimeout(() => (secOpen ? again() : load()), 30000); }; again();
  }
  function gridView() {
    view = 'grid';
    const S0 = ST, drawn = !!S0.draw_at, me = mineId();
    step = drawn ? 'wait' : 'grid';
    let h = (IN ? '<button type="button" class="back" data-a="home">' + esc(t('back')) + '</button>' : '') + head() + '<h2>' + esc(S0.title) + '</h2>';
    if (drawn) h += '<h2>⏳ ' + esc(t('wait')) + '</h2><div class="count" id="cnt">--:--:--</div>' + ('Notification' in W && Notification.permission === 'default' ? '<button type="button" class="btn ghost" data-a="remind">' + esc(t('remind')) + '</button>' : '');
    h += rule();
    if (!drawn) h += '<h2>👇 ' + esc(t('tapName')) + '</h2>';
    h += '<div class="grid">' + S0.people.map(p => '<button type="button" class="card' + (p.id === me ? ' me' : '') + '" data-a="pick" data-id="' + p.id + '">' + (p.done ? '<span class="ok">✅</span>' : '') + avatar(p.name, p.age) + esc(p.name) + '<small>' + esc(p.age) + ' ' + esc(t('yrs')) + (p.done ? ' · ' + esc(t('done')) : '') + '</small></button>').join('') + '</div>';
    if (S0.admin) h += adminPanel();
    app.innerHTML = h;
    if (drawn) { const up = () => { const ms = new Date(S0.draw_at).getTime() - (Date.now() + S0._off); const el = $('#cnt'); if (ms <= 0) { clearInterval(tick); load(); return; } if (el) { const s = Math.floor(ms / 1000); el.textContent = [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(x => String(x).padStart(2, '0')).join(':'); } }; up(); tick = setInterval(up, 1000); }
  }
  function adminPanel() {
    const S0 = ST, n = S0.people.length, d = S0.people.filter(p => p.done).length, all = d === n;
    let h = '<div class="panel"><h2>⭐ ' + esc(t('admin')) + '</h2>';
    if (!S0.draw_at) {
      h += all ? '<div class="done-all">' + esc(t('allDone')) + '</div>' : '<p style="text-align:center"><span class="badge">' + esc(t('ofDone', { a: d, b: n })) + '</span></p>';
      h += '<button type="button" class="btn red" data-a="draw"' + (all ? '' : ' disabled') + '><span class="ic">🎲</span>' + esc(t('draw')) + '</button>';
      if (!all) h += '<button type="button" class="btn ghost" data-a="drawany">' + esc(t('drawAny')) + '</button>';
      h += shareBtns(T);
      h += '<label>' + esc(t('cap')) + '</label><div class="row"><input id="aCap" type="number" inputmode="numeric" min="0" max="1000" value="' + esc(S0.cap) + '"><button type="button" class="btn ghost" style="width:auto;margin:0" data-a="cap">' + esc(t('setCap')) + '</button></div>';
      h += '<h2>👨‍👩‍👧‍👦</h2>' + S0.people.map(p => '<div class="row" style="margin:6px 0"><span style="flex:1">' + (p.done ? '✅ ' : '⬜ ') + esc(p.name) + ' (' + esc(p.age) + ')</span>' + (p.claimed ? '<button type="button" class="x" data-a="unlock" data-id="' + p.id + '" data-n="' + esc(p.name) + '" aria-label="' + esc(t('unlock')) + '">🔓</button>' : '') + '<button type="button" class="x" data-a="rm" data-id="' + p.id + '" data-n="' + esc(p.name) + '">✕</button></div>').join('');
      h += '<div class="row" style="margin-top:8px"><input id="aName" maxlength="40" placeholder="' + esc(t('name')) + '"><input id="aAge" class="age" type="number" inputmode="numeric" placeholder="' + esc(t('age')) + '"><button type="button" class="x" data-a="add">＋</button></div>';
    } else {
      h += shareBtns(T) + S0.people.filter(p => p.claimed).map(p => '<div class="row" style="margin:6px 0"><span style="flex:1">' + esc(p.name) + '</span><button type="button" class="x" data-a="unlock" data-id="' + p.id + '" data-n="' + esc(p.name) + '">🔓</button></div>').join('');
      if (!S0.revealed) h += '<button type="button" class="btn gold" data-a="revealnow"><span class="ic">⏩</span>' + esc(t('revealNow')) + '</button>';
      if (!S0.revealed) h += '<button type="button" class="btn ghost" data-a="undraw">↩ ' + esc(t('undraw')) + '</button>';
    }
    h += '<button type="button" class="btn gold" data-a="sec" data-k="all"><span class="ic">👀</span>' + esc(t('allBtn')) + '</button>';
    h += '<button type="button" class="btn ghost" data-a="sec" data-k="pins">🔢 ' + esc(t('pinsBtn')) + '</button>';
    if (S0.draw_at) h += '<button type="button" class="btn ghost" data-a="sec" data-k="pairs">🔀 ' + esc(t('pairsBtn')) + '</button>';
    h += '<div id="sec">' + secHtml() + '</div>';
    return h + '</div>';
  }
  /* the organiser's secrets (PINs, pairs): fetched only on a tap, never part of the normal page */
  function secHtml() {
    if (!secOpen || !secData) return '';
    const ppl = secData.people;
    let h = '<div class="sec"><button type="button" class="btn ghost" data-a="sechide">🙈 ' + esc(t('hide')) + '</button>';
    if (secOpen === 'all') {
      /* one card per person: who they give to and what that person wishes for (before the draw: their own wishes) */
      const wl = ws => (ws || []).length ? '<ol class="allw">' + ws.map(w => '<li><b>' + esc(w.t || w.u) + '</b>' + (w.n ? ' <small>' + esc(w.n) + '</small>' : '') + (w.u ? ' <a href="' + esc(w.u) + '" target="_blank" rel="noopener nofollow">🔗</a>' : '') + '</li>').join('') + '</ol>' : '<p class="allno">' + esc(t('noWy')) + '</p>';
      h += '<p style="text-align:center">' + esc(t(secData.drawn ? 'allHint' : 'allWait')) + '</p>' + ppl.map(p => { const r = secData.drawn ? ppl.find(q => q.id === p.to) : null;
        return '<div class="allrow">' + (r ? '<p class="allh">🎅 <b>' + esc(p.name) + '</b> ' + esc(t('gives')) + ' 🎁 <b>' + esc(r.name) + '</b> <small>' + (p.budget > 0 ? '€' + esc(p.budget) : '€0 🖍️') + '</small></p>' + wl(r.wishes) : '<p class="allh"><b>' + esc(p.name) + '</b> ' + esc(t('wantsL')) + '</p>' + wl(p.wishes)) + '</div>'; }).join('');
    } else if (secOpen === 'pins') {
      h += '<p style="text-align:center">' + esc(t('pinsHint')) + '</p>' + ppl.map(p => { const msg = t('pinMsg', { n: p.name, u: linkOf(T), p: p.pin }); return '<div class="pinrow"><span class="pn">' + esc(p.name) + '</span><b class="pin">' + esc(p.pin) + '</b>' +
        '<a class="x" target="_blank" rel="noopener" aria-label="WhatsApp" href="https://wa.me/?text=' + encodeURIComponent(msg) + '">💬</a><button type="button" class="x" data-a="pincopy" data-m="' + esc(msg) + '" aria-label="copy">📋</button>' +
        '<button type="button" class="x" data-a="pinreset" data-id="' + p.id + '" data-n="' + esc(p.name) + '" aria-label="' + esc(t('pinReset')) + '">🔄</button></div>'; }).join('');
    } else {
      h += '<p style="text-align:center">' + esc(t('pairsHint')) + '</p>' + ppl.map(p => '<div class="pairrow"><span>🎅 <b>' + esc(p.name) + '</b> <small>' + (p.budget > 0 ? '€' + esc(p.budget) : '€0 🖍️') + '</small></span><span>➜</span><select data-g="' + p.id + '"' + (p.to === p.id ? ' class="bad"' : '') + '>' +
        ppl.filter(q => q.id !== p.id || p.to === p.id).map(q => '<option value="' + q.id + '"' + (q.id === p.to ? ' selected' : '') + '>🎁 ' + esc(q.name) + '</option>').join('') + '</select></div>').join('') +
        '<p class="err" id="pErr"></p><button type="button" class="btn red" data-a="pairssave"><span class="ic">💾</span>' + esc(t('pairsSave')) + '</button>';
    }
    return h + '</div>';
  }
  async function openSec(k) {
    try { secData = k === 'all' ? await rpc('santa_overview', { p_token: T, p_admin: adminKey() }) : await rpc('santa_admin', { p_token: T, p_admin: adminKey(), p_action: 'secrets', p_args: {} }); secOpen = k; } catch (e) { toast(t('err')); return; }
    const el = $('#sec'); if (el) el.innerHTML = secHtml();
  }
  app.addEventListener('change', e => {
    const sel = e.target.closest && e.target.closest('select[data-g]'); if (!sel || !secData) return;
    const ppl = secData.people, g = ppl.find(p => p.id === sel.dataset.g), nr = sel.value; if (!g || g.to === nr) return;
    const o = ppl.find(p => p.to === nr && p.id !== g.id); if (o) o.to = g.to; g.to = nr;
    const el = $('#sec'); if (el) el.innerHTML = secHtml();
  });
  async function admin(action, args) {
    try { await rpc('santa_admin', { p_token: T, p_admin: adminKey(), p_action: action, p_args: args || {} }); } catch (e) { toast(e.santa && /3 to 40/.test(e.santa) ? t('min3') : t('err')); }
    load();
  }
  function draftKey(pid) { return 'santa.draft.' + T + '.' + pid; }
  /* 11 Dec 2026: a name opens only with its own 4-digit PIN (checked on the server); this phone remembers a right PIN */
  async function pick(pid) {
    if (!pins()[pid]) return pinView(pid);
    LS.set('santa.last.' + T, pid);
    view = ST.draw_at ? 'grid' : 'wish'; await load(pid);
    if (!ST.me) { view = 'grid'; pinView(pid); }
  }
  function pinView(pid) {
    clearInterval(tick); clearTimeout(poll); view = 'pin';
    const p = ST.people.find(x => x.id === pid); if (!p) return gridView();
    app.innerHTML = '<button type="button" class="back" data-a="grid">' + esc(t('back')) + '</button><div class="reveal" style="animation:none">' + avatar(p.name, p.age) + '<h2>' + esc(p.name) + '</h2></div>' +
      '<div class="panel" style="text-align:center"><label style="font-size:22px">🔒 ' + esc(t('pinAsk')) + '</label><input id="pinIn" class="pinin" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="one-time-code" maxlength="4">' +
      '<p style="font-size:15px">' + esc(t('pinHelp')) + '</p><p class="err" id="pinErr"></p><button type="button" class="btn" data-a="pingo" data-id="' + pid + '"><span class="ic">🔓</span>' + esc(t('pinGo')) + '</button></div>';
    const i = $('#pinIn'); if (i) { i.focus(); i.onkeydown = e => { if (e.key === 'Enter') pinGo(pid, D.querySelector('[data-a="pingo"]')); }; }
  }
  async function pinGo(pid, btn) {
    const v = ($('#pinIn').value || '').replace(/\D/g, '');
    if (v.length !== 4) { $('#pinErr').textContent = t('pinAsk'); return; }
    if (btn) btn.disabled = true;
    let s;
    try { s = await rpc('santa_state', { p_token: T, p_person: pid, p_key: keys()[pid] || null, p_admin: adminKey(), p_pin: v }); }
    catch (e) { if (btn) btn.disabled = false; $('#pinErr').textContent = t('err'); return; }
    if (!s.me || !s.me.pin_ok) { if (btn) btn.disabled = false; $('#pinErr').textContent = s.pin_locked ? t('pinLock') : t('pinBad'); $('#pinIn').value = ''; return; }
    setPin(pid, v); LS.set('santa.last.' + T, pid);
    view = s.draw_at ? 'grid' : 'wish'; load(pid);
  }
  function wishView(pid) {
    view = 'wish'; step = 'wish';
    const p = ST.people.find(x => x.id === pid); if (!p) return gridView();
    const ws = LS.get(draftKey(pid), null) || (ST.me && ST.me.wishes) || [];
    const box = i => { const w = ws[i] || {}; return '<div class="wish"><div class="n">🎁 ' + (i + 1) + '</div><label>' + esc(t('wish')) + '</label><input class="wt" maxlength="120" value="' + esc(w.t) + '"><label>🔗 ' + esc(t('link')) + '</label><input class="wu" type="url" inputmode="url" maxlength="500" placeholder="https://" value="' + esc(w.u) + '"><label>📝 ' + esc(t('note')) + '</label><input class="wn" maxlength="200" value="' + esc(w.n) + '"></div>'; };
    app.innerHTML = '<button type="button" class="back" data-a="grid">' + esc(t('back')) + '</button><div class="reveal" style="animation:none">' + avatar(p.name, p.age) + '<h2>' + esc(p.name) + ': ' + esc(t('yourWishes')) + '</h2></div>' +
      '<div class="rule"><span class="gifts">🎁🎁🎁 ➜ 🎁</span><span class="big">' + esc(t('oneOf3')) + '</span></div>' +
      box(0) + box(1) + box(2) + '<p class="err" id="wErr"></p><button type="button" class="btn" data-a="save" data-id="' + pid + '"><span class="ic">💾</span>' + esc(t('save')) + '</button>' +
      rule() + '<button type="button" class="btn ghost" data-a="grid">👥 ' + esc(t('notMe')) + '</button>';
    app.oninput = () => { if (view === 'wish') LS.set(draftKey(pid), readWishes()); };
  }
  function readWishes() { return [...D.querySelectorAll('.wish')].map(b => ({ t: b.querySelector('.wt').value.trim(), u: b.querySelector('.wu').value.trim(), n: b.querySelector('.wn').value.trim() })); }
  async function save(pid, btn) {
    const ws = readWishes().map(w => (w.u && !/^https?:\/\//i.test(w.u) ? Object.assign(w, { u: 'https://' + w.u }) : w));
    if (!ws.some(w => w.t || w.u)) { $('#wErr').textContent = t('needOne'); return; }
    LS.set(draftKey(pid), ws); btn.disabled = true;
    try {
      const r = await rpc('santa_save', { p_token: T, p_person: pid, p_key: keys()[pid] || null, p_wishes: ws, p_pin: pins()[pid] || null });
      const all = keys(); all[pid] = r.key; LS.set('santa.keys.' + T, all); LS.set('santa.last.' + T, pid); LS.del(draftKey(pid));
      toast('✅ ' + t('saved')); view = 'grid'; load(pid);
    } catch (e) { btn.disabled = false; $('#wErr').textContent = e.santa === 'pin' ? t('pinBad') : e.santa === 'claimed' ? t('claimed') : t('err'); }
  }
  function revealView() {
    view = 'reveal';
    const S0 = ST, me = mineId(), held = Object.keys(pins());
    if (!me || !S0.gift) {
      step = 'grid';
      app.innerHTML = head() + '<h2>' + esc(t('revealed')) + '</h2>' + rule() + '<h2>👇 ' + esc(t('tapName')) + '</h2><div class="grid">' + S0.people.map(p => '<button type="button" class="card' + (held.includes(p.id) ? ' me' : '') + '" data-a="pick" data-id="' + p.id + '">' + avatar(p.name, p.age) + esc(p.name) + '</button>').join('') + '</div>' + (S0.admin ? adminPanel() : '');
      return;
    }
    const seenK = 'santa.seen.' + T + '.' + me, seen = LS.get(seenK, false);
    if (!seen) { toast(t('revealed')); try { if ('Notification' in W && Notification.permission === 'granted') new Notification('🎅 ' + t('title'), { body: t('revealed'), icon: '../icon-192.png' }); } catch (e) { } }
    const g = S0.gift, meP = S0.people.find(p => p.id === me) || { name: '' };
    const body = () => {
      step = 'reveal'; LS.set(seenK, true);
      app.innerHTML = head() + '<div class="reveal"><p>' + esc(meP.name) + ', ' + esc(t('youGift')) + ':</p>' + avatar(g.name, g.age) + '<h1 style="font-size:38px">🎉 ' + esc(g.name) + ' 🎉</h1>' +
        '<div class="budget">' + (g.budget > 0 ? '💶 ' + esc(t('upTo', { n: g.budget })) : '🖍️ ' + esc(t('kid'))) + '</div></div>' +
        '<h2>' + esc(t('theirW')) + '</h2>' + ((g.wishes || []).length ? g.wishes.map((w, i) => '<div class="gl"><b>🎁 ' + (i + 1) + '. ' + esc(w.t) + '</b>' + (w.n ? '<p>📝 ' + esc(w.n) + '</p>' : '') + (w.u ? '<p>🔗 <a href="' + esc(w.u) + '" target="_blank" rel="noopener nofollow">' + esc(w.u) + '</a></p>' : '') + '</div>').join('') : '<p style="text-align:center">' + esc(t('noW')) + '</p>') +
        rule() + '<p style="text-align:center;font-size:22px">' + esc(t('secret')) + '</p>' +
        (held.length > 1 ? '<button type="button" class="btn ghost" data-a="others">👥 ' + esc(t('notMe')) + '</button>' : '') + (S0.admin ? adminPanel() : '');
    };
    if (seen) return body();
    step = 'box';
    app.innerHTML = head() + '<h2>' + esc(t('revealed')) + '</h2><div class="box" data-a="openbox" role="button" tabindex="0">🎁</div><h2>👆 ' + esc(t('tapBox')) + '</h2>' + rule();
    app.__openBox = body;
  }

  app.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'new') create();
    else if (a === 'home') { T = ''; ST = null; clearInterval(tick); clearTimeout(poll); try { history.replaceState(null, '', location.pathname + (IN ? '?in=1' : '')); } catch (x) { } home(); }
    else if (a === 'open') go(b.dataset.t);
    else if (a === 'addrow') $('#cRows').insertAdjacentHTML('beforeend', personRow('', ''));
    else if (a === 'delrow') { if (D.querySelectorAll('#cRows .row').length > 3) b.parentNode.remove(); }
    else if (a === 'docreate') doCreate(b);
    else if (a === 'reload') load();
    else if (a === 'pick') pick(b.dataset.id);
    else if (a === 'grid') { view = 'grid'; app.oninput = null; gridView(); }
    else if (a === 'others') { LS.del('santa.last.' + T); load(); }
    else if (a === 'save') save(b.dataset.id, b);
    else if (a === 'copy') { const u = b.dataset.u; if (navigator.share) navigator.share({ title: t('title'), text: t('shareTxt'), url: u }).catch(() => { }); else { try { navigator.clipboard.writeText(u); toast(t('copied')); } catch (x) { prompt('', u); } } }
    else if (a === 'draw') { if (confirm(t('drawQ'))) admin('draw'); }
    else if (a === 'drawany') { if (confirm(t('drawQ'))) admin('draw', { force: true }); }
    else if (a === 'undraw') admin('undraw');
    else if (a === 'cap') admin('cap', { cap: parseInt($('#aCap').value, 10) || 0 });
    else if (a === 'unlock') { if (confirm(t('unlockQ', { n: b.dataset.n }))) admin('unlock', { id: b.dataset.id }); }
    else if (a === 'rm') { if (confirm(t('removeQ', { n: b.dataset.n }))) admin('remove', { id: b.dataset.id }); }
    else if (a === 'add') { const n = $('#aName').value.trim(); if (n) admin('add', { name: n, age: parseInt($('#aAge').value, 10) || 30 }); }
    else if (a === 'revealnow') { if (confirm(t('revealNowQ'))) admin('reveal_now'); }
    else if (a === 'sec') openSec(b.dataset.k);
    else if (a === 'sechide') { secOpen = ''; secData = null; const el = $('#sec'); if (el) el.innerHTML = ''; }
    else if (a === 'pincopy') { try { navigator.clipboard.writeText(b.dataset.m); toast('📋 ✓'); } catch (x) { prompt('', b.dataset.m); } }
    else if (a === 'pinreset') { if (confirm(t('pinResetQ', { n: b.dataset.n }))) rpc('santa_admin', { p_token: T, p_admin: adminKey(), p_action: 'pin_reset', p_args: { id: b.dataset.id } }).then(() => openSec('pins'), () => toast(t('err'))); }
    else if (a === 'pairssave') {
      const ppl = secData ? secData.people : []; if (!ppl.length) return;
      if (ppl.some(p => p.to === p.id || !p.to)) { $('#pErr').textContent = t('pairsBad'); return; }
      b.disabled = true;
      rpc('santa_admin', { p_token: T, p_admin: adminKey(), p_action: 'pairs_set', p_args: { pairs: ppl.map(p => ({ g: p.id, r: p.to })) } })
        .then(() => { toast('✅ ' + t('pairsSaved')); openSec('pairs'); }, () => { b.disabled = false; $('#pErr').textContent = t('pairsBad'); });
    }
    else if (a === 'pingo') pinGo(b.dataset.id, b);
    else if (a === 'remind') { try { Notification.requestPermission().then(() => render()); } catch (x) { } }
    else if (a === 'openbox' && app.__openBox) app.__openBox();
  });

  if (T) load(); else home();
  W.LowiSanta = { t, avatar };
})();

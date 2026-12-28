/* LOWiSPIKE share-in rules (pure, no DOM). 20 Dec 2026.
   The owner, 19 Dec 2026: "I want the shortest of shortcuts from, you watch a video on TikTok and then you can just copy a link and
   you don't have to open the app. To post this video into the shared cross-platform FYP." And 16 Dec: "If it doesn't take literally
   two seconds, they're not doing it."
   Three ways in, one feed (the posts table the For You page already reads):
     - Android / desktop: the system share sheet (manifest share_target -> share-in/), posted at once;
     - iPhone: an Apple Shortcut that POSTs {key, url} to the server function share-in (a web app cannot be in the iPhone share sheet);
     - anywhere: Copy link, open For You, tap "Paste link" (one tap; the clipboard is read only in that tap).
   This file: which links count, the wait list of the landing page, the texts (EN / DE / ES) and the shortcut recipe.
   The server keeps its own copy of the link rule (supabase/functions/share-in/rules.ts); tests/share-in-20261220.test.cjs holds
   the two together. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.LowiShareInCore = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  /* the video hosts a shared link may point at: TikTok, YouTube, Instagram (each with its short-link host) */
  const HOSTS = [
    ['tiktok', /^(?:[a-z0-9-]+\.)*tiktok\.com$/],
    ['youtube', /^(?:[a-z0-9-]+\.)*youtube\.com$|^youtu\.be$/],
    ['instagram', /^(?:[a-z0-9-]+\.)*instagram\.com$|^instagr\.am$/]
  ];
  const MAX_URL = 600;
  function platOf(u) {
    let x; try { x = new URL(String(u || '')); } catch (e) { return ''; }
    if (!/^https?:$/.test(x.protocol) || x.username || x.password || x.port) return '';
    const h = x.hostname.toLowerCase();
    for (const [p, re] of HOSTS) if (re.test(h)) return p;
    return '';
  }
  /* the first allowed video link in what was shared or copied (a share sheet may put the link in url, text or title, often with
     words around it), as https, or '' */
  function pick(v) {
    const parts = v && typeof v === 'object' ? [v.url, v.text, v.title] : [v];
    for (const part of parts) {
      const m = String(part == null ? '' : part).slice(0, 4000).match(/https?:\/\/[^\s<>"'`]+/gi) || [];
      for (let s of m) {
        s = s.replace(/[),.;!?\]]+$/, '');
        if (s.length > MAX_URL || !platOf(s)) continue;
        try { const x = new URL(s); x.protocol = 'https:'; x.hash = ''; return x.href; } catch (e) { /* next */ }
      }
    }
    return '';
  }

  /* ---------- the landing page's wait list (a link shared while the server could not take it) ---------- */
  const QKEY = 'lowi.sharein.q', QMAX = 10, QAGE = 7 * 864e5;
  function qClean(list, now) {
    const seen = new Set(), out = [];
    (Array.isArray(list) ? list : []).forEach(e => {
      if (!e || typeof e !== 'object') return;
      const u = pick(e.u), at = +e.at || 0;
      if (!u || seen.has(u) || !(at > 0) || now - at > QAGE || at > now + 6e4) return;
      seen.add(u); out.push({ u, at });
    });
    return out.slice(-QMAX);
  }
  function qAdd(list, url, now) { const u = pick(url); const q = qClean(list, now); if (!u || q.some(e => e.u === u)) return q; q.push({ u, at: now }); return q.slice(-QMAX); }
  function qTake(list, now) { const q = qClean(list, now); const first = q.shift() || null; return { url: first ? first.u : '', rest: q }; }

  /* ---------- the personal share key and the server ---------- */
  const KEY_RE = /^[A-Za-z0-9_-]{43}$/; /* 32 random bytes, base64url */
  const okKey = k => typeof k === 'string' && KEY_RE.test(k);
  const endpoint = base => { const b = String(base || '').replace(/\/+$/, ''); return /^https:\/\/[a-z0-9.-]+$/i.test(b) ? b + '/functions/v1/share-in' : ''; };
  /* the owner's signed shortcut: only an iCloud shortcut link */
  const okShortcut = u => typeof u === 'string' && /^https:\/\/www\.icloud\.com\/shortcuts\/[a-f0-9]{32}$/.test(u);
  /* what the server answers -> which line the person sees (never a raw error) */
  function outcome(status, j) {
    j = j && typeof j === 'object' ? j : {};
    if (status >= 200 && status < 300 && j.ok) return j.dup ? 'dup' : 'done';
    const e = String(j.error || '');
    if (e === 'link') return 'nolink';
    if (e === 'off_topic') return 'off';
    if (e === 'limit' || status === 429) return 'limit';
    if (e === 'removed') return 'no';
    return 'later'; /* older server (bad_action, 404), sign-in, offline: keep it and post from the app */
  }

  const STR = {
    en: {
      paste: 'Paste link', pasteBar: 'Paste a video link', pasteAria: 'Paste a copied video link and post it to For You',
      nolink: 'No video link found. In TikTok tap Share, then Copy link.',
      posting: 'Posting…', done: 'Posted to For You', dup: 'Already in For You', doneSub: 'You can go back to your video.',
      later: 'Saved. It posts when you open For You.', off: 'This link doesn\u2019t look insulin-friendly, so it can\u2019t go in For You.',
      limit: 'That\u2019s a lot for now. Try again a little later.', no: 'This can\u2019t be posted right now.',
      landNolink: 'No video link found. Share a TikTok, YouTube or Instagram video.',
      open: 'Open For You', studio: 'Also keep it in the Studio',
      auto: 'Posting it for you…', needLine: 'Add one line about it, then tap {post}.',
      row: 'Share from TikTok', rowSub: 'Post a video without opening LOWiSPIKE',
      title: 'Share from TikTok', sub: 'Put a TikTok, YouTube or Instagram video into For You, fast.',
      nowT: 'Works right now', now1: 'In TikTok tap Share, then Copy link.', now2: 'Open For You and tap Paste link. Posted.',
      andT: 'Android', and1: 'Add LOWiSPIKE to your home screen once.', and2: 'In TikTok tap Share, then LOWiSPIKE. It is posted at once.',
      iosT: 'iPhone', iosWhy: 'An iPhone does not let web apps into its Share menu. A shortcut does the same job. You set it up once.',
      add: 'Add shortcut', add1: 'Create your key and copy it.', add2: 'Tap Add shortcut and paste the key when it asks.', add3: 'In TikTok tap Share, then Post to LOWiSPIKE.',
      hand: 'Build it by hand', h1: 'Open the Shortcuts app, tap +, then "Show in Share Sheet".', h2: 'Add "Get Contents of URL". Paste this:', h3: 'Add "Show Notification". Name it Post to LOWiSPIKE.',
      keyT: 'Your share key', keyWhy: 'It can only post links to For You as you. Nothing else.',
      make: 'Create my key', fresh: 'New key', off2: 'Switch off', copy: 'Copy', copied: 'Copied',
      keyOn: 'Your key is on.', keyOnce: 'Copy it now. It is shown only once.', keyOff: 'No key yet.', keyGone: 'Key switched off.', used: n => n === 1 ? 'Used once.' : 'Used ' + n + ' times.',
      soon: 'This arrives with the next update. Paste link works today.', fail: 'That didn\u2019t work. Try again.', signin: 'Open LOWiSPIKE once, then try again.',
      ownerT: 'Owner: shortcut link', ownerPh: 'https://www.icloud.com/shortcuts/…', save: 'Save', saved: 'Saved', badLink: 'That is not an iCloud shortcut link.', back: 'Back'
    },
    de: {
      paste: 'Link einfügen', pasteBar: 'Video-Link einfügen', pasteAria: 'Kopierten Video-Link einfügen und in Für dich posten',
      nolink: 'Kein Video-Link gefunden. In TikTok auf Teilen tippen, dann Link kopieren.',
      posting: 'Wird gepostet…', done: 'In Für dich gepostet', dup: 'Schon in Für dich', doneSub: 'Du kannst zurück zu deinem Video.',
      later: 'Gemerkt. Es wird gepostet, wenn du Für dich öffnest.', off: 'Dieser Link wirkt nicht insulinfreundlich, deshalb kann er nicht in Für dich.',
      limit: 'Das ist gerade viel. Versuch es gleich noch einmal.', no: 'Das kann gerade nicht gepostet werden.',
      landNolink: 'Kein Video-Link gefunden. Teile ein Video von TikTok, YouTube oder Instagram.',
      open: 'Für dich öffnen', studio: 'Auch im Studio merken',
      auto: 'Wird für dich gepostet…', needLine: 'Schreib eine Zeile dazu, dann tippe auf {post}.',
      row: 'Aus TikTok teilen', rowSub: 'Ein Video posten, ohne LOWiSPIKE zu öffnen',
      title: 'Aus TikTok teilen', sub: 'Ein Video von TikTok, YouTube oder Instagram schnell in Für dich bringen.',
      nowT: 'Geht sofort', now1: 'In TikTok auf Teilen tippen, dann Link kopieren.', now2: 'Für dich öffnen und auf Link einfügen tippen. Gepostet.',
      andT: 'Android', and1: 'LOWiSPIKE einmal zum Startbildschirm hinzufügen.', and2: 'In TikTok auf Teilen tippen, dann LOWiSPIKE. Es ist sofort gepostet.',
      iosT: 'iPhone', iosWhy: 'Ein iPhone lässt Web-Apps nicht in sein Teilen-Menü. Ein Kurzbefehl macht dasselbe. Du richtest ihn einmal ein.',
      add: 'Kurzbefehl hinzufügen', add1: 'Erstelle deinen Schlüssel und kopiere ihn.', add2: 'Tippe auf Kurzbefehl hinzufügen und füge den Schlüssel ein, wenn er fragt.', add3: 'In TikTok auf Teilen tippen, dann Post to LOWiSPIKE.',
      hand: 'Selbst bauen', h1: 'Kurzbefehle-App öffnen, + tippen, dann „Im Share-Sheet anzeigen“.', h2: '„Inhalte von URL abrufen“ hinzufügen. Das hier einfügen:', h3: '„Mitteilung anzeigen“ hinzufügen. Nenne ihn Post to LOWiSPIKE.',
      keyT: 'Dein Teilen-Schlüssel', keyWhy: 'Er kann nur Links als du in Für dich posten. Sonst nichts.',
      make: 'Schlüssel erstellen', fresh: 'Neuer Schlüssel', off2: 'Ausschalten', copy: 'Kopieren', copied: 'Kopiert',
      keyOn: 'Dein Schlüssel ist an.', keyOnce: 'Jetzt kopieren. Er wird nur einmal gezeigt.', keyOff: 'Noch kein Schlüssel.', keyGone: 'Schlüssel ausgeschaltet.', used: n => n === 1 ? 'Einmal benutzt.' : n + ' Mal benutzt.',
      soon: 'Das kommt mit dem nächsten Update. Link einfügen geht schon heute.', fail: 'Das hat nicht geklappt. Versuch es noch einmal.', signin: 'Öffne LOWiSPIKE einmal, dann versuch es noch einmal.',
      ownerT: 'Besitzer: Link zum Kurzbefehl', ownerPh: 'https://www.icloud.com/shortcuts/…', save: 'Speichern', saved: 'Gespeichert', badLink: 'Das ist kein iCloud-Link zu einem Kurzbefehl.', back: 'Zurück'
    },
    es: {
      paste: 'Pegar enlace', pasteBar: 'Pegar enlace de vídeo', pasteAria: 'Pegar un enlace de vídeo copiado y publicarlo en Para ti',
      nolink: 'No hay enlace de vídeo. En TikTok toca Compartir y luego Copiar enlace.',
      posting: 'Publicando…', done: 'Publicado en Para ti', dup: 'Ya está en Para ti', doneSub: 'Puedes volver a tu vídeo.',
      later: 'Guardado. Se publica cuando abras Para ti.', off: 'Este enlace no parece apto para la insulina, así que no puede ir en Para ti.',
      limit: 'Es mucho por ahora. Prueba otra vez en un momento.', no: 'Esto no se puede publicar ahora.',
      landNolink: 'No hay enlace de vídeo. Comparte un vídeo de TikTok, YouTube o Instagram.',
      open: 'Abrir Para ti', studio: 'Guardarlo también en el Studio',
      auto: 'Publicándolo por ti…', needLine: 'Escribe una línea y toca {post}.',
      row: 'Compartir desde TikTok', rowSub: 'Publica un vídeo sin abrir LOWiSPIKE',
      title: 'Compartir desde TikTok', sub: 'Lleva un vídeo de TikTok, YouTube o Instagram a Para ti, rápido.',
      nowT: 'Funciona ya', now1: 'En TikTok toca Compartir y luego Copiar enlace.', now2: 'Abre Para ti y toca Pegar enlace. Publicado.',
      andT: 'Android', and1: 'Añade LOWiSPIKE a tu pantalla de inicio una vez.', and2: 'En TikTok toca Compartir y luego LOWiSPIKE. Se publica al momento.',
      iosT: 'iPhone', iosWhy: 'Un iPhone no deja entrar apps web en su menú Compartir. Un atajo hace lo mismo. Lo preparas una vez.',
      add: 'Añadir atajo', add1: 'Crea tu clave y cópiala.', add2: 'Toca Añadir atajo y pega la clave cuando la pida.', add3: 'En TikTok toca Compartir y luego Post to LOWiSPIKE.',
      hand: 'Hacerlo a mano', h1: 'Abre la app Atajos, toca + y luego «Mostrar en la hoja de compartir».', h2: 'Añade «Obtener contenido de URL». Pega esto:', h3: 'Añade «Mostrar notificación». Llámalo Post to LOWiSPIKE.',
      keyT: 'Tu clave para compartir', keyWhy: 'Solo puede publicar enlaces en Para ti en tu nombre. Nada más.',
      make: 'Crear mi clave', fresh: 'Clave nueva', off2: 'Apagar', copy: 'Copiar', copied: 'Copiado',
      keyOn: 'Tu clave está activa.', keyOnce: 'Cópiala ahora. Solo se muestra una vez.', keyOff: 'Aún no hay clave.', keyGone: 'Clave apagada.', used: n => n === 1 ? 'Usada una vez.' : 'Usada ' + n + ' veces.',
      soon: 'Esto llega con la próxima actualización. Pegar enlace ya funciona.', fail: 'No ha funcionado. Prueba otra vez.', signin: 'Abre LOWiSPIKE una vez y prueba otra vez.',
      ownerT: 'Propietario: enlace del atajo', ownerPh: 'https://www.icloud.com/shortcuts/…', save: 'Guardar', saved: 'Guardado', badLink: 'Eso no es un enlace de atajo de iCloud.', back: 'Atrás'
    }
  };
  const lang = l => { l = String(l || 'en').slice(0, 2).toLowerCase(); return STR[l] ? l : 'en'; };
  const t = (k, l) => { const s = STR[lang(l)][k]; return s == null ? STR.en[k] : s; };

  /* what the person pastes into "Get Contents of URL" when they build the shortcut by hand */
  function recipe(base, key) {
    return endpoint(base) + '\nPOST \u00b7 JSON\nkey = ' + (okKey(key) ? key : '<key>') + '\nurl = Shortcut Input';
  }
  return { HOSTS, MAX_URL, platOf, pick, QKEY, QMAX, QAGE, qClean, qAdd, qTake, KEY_RE, okKey, endpoint, okShortcut, outcome, STR, lang, t, recipe };
});

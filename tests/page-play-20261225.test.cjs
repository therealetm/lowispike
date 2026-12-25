'use strict';
/* 25 Dec 2026, a preview for podcast and video (DECISIONS.md "a preview for podcast and video"). Emmanuel, with another link
   service's podcast preview as the example: "And image 2, you see how the preview looks like."
   A link to ONE show, episode, playlist, album, track or video on a service with an official embeddable player opens a panel
   on the page instead of leaving at once. In it: our own header, one button "Play here" that loads the official player right
   there, one line that says nothing is loaded before that tap, and one button that opens the service.
   These tests pin:
   - the address rule: exact patterns only, the player's address is derived from the link's text, look-alikes are refused;
   - no frame and no player address anywhere in the page's markup before the tap;
   - the frame the tap makes (its attributes), and that only that tap makes it;
   - a running player is not taken away by a redraw, and stops when its panel closes;
   - the words in English, German and Spanish.
   No network, no browser. Made-up ids only. */
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const K = require('../page-kit-core.js');
const core = read('page-kit-core.js'), pp = read('profile-page.js'), css = read('profile-page.css');
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, 'not found: ' + a.slice(0, 50) + ' ... ' + b.slice(0, 50)); return s.slice(i, j); };
const SP = '0000000000000000Lena0', YT = 'Lena0000001', LIST = 'PL0000000000Lena01';   /* 21 + one digit = Spotify's 22; YouTube's 11; a playlist */
const EP = 'https://open.spotify.com/episode/' + SP + '1', VID = 'https://www.youtube.com/watch?v=' + YT;
const kit = () => ({ v: 1, links: [{ t: 'Lena\'s Kitchen', u: 'https://lena-kocht.example/' }, { t: 'Dinner in 20 minutes', s: 'Episode 12 of my podcast', u: EP + '?si=abc', k: 'podcast' }, { t: 'How I cut an onion', u: VID },
    { t: 'Newsletter', u: 'https://lena-kocht.example/newsletter', k: 'news' }, { t: 'Shop', u: 'https://lena-kocht.example/shop', k: 'shop' }, { t: 'Agency', u: 'https://agentur.example/lena' }, { t: 'Walking Club', u: 'https://walk.example/berlin' },
    { t: 'My podcast', u: 'https://open.spotify.com/show/' + SP + '2' }, { t: 'All my videos', u: 'https://www.youtube.com/playlist?list=' + LIST }, { t: 'YouTube', u: 'https://www.youtube.com/@lenakocht' }, { t: 'Instagram', u: 'https://www.instagram.com/lena.kocht' }] });
const page = (k, l, w) => { const o = { l: l || 'en', name: 'Lena' }, B = K.bento(K.clean(k, {}).kit, 0, { w: w || 390, h: 844 }, o); return { B, html: K.bentoHTML(B, { name: 'Lena' }, o) }; };
const EMBED = /^https:\/\/(open\.spotify\.com\/embed\/(show|episode|playlist|album|track)\/[A-Za-z0-9]{22}|www\.youtube-nocookie\.com\/embed\/([A-Za-z0-9_-]{11}|videoseries\?list=[A-Za-z0-9_-]{13,64}))$/;

test('the address rule accepts the exact patterns and writes the player\'s address itself', () => {
    const yes = [
        ['https://open.spotify.com/show/' + SP + '1', 'spotify', 'show', 'https://open.spotify.com/embed/show/' + SP + '1'],
        ['https://open.spotify.com/episode/' + SP + '1?si=abc_DEF-123', 'spotify', 'episode', 'https://open.spotify.com/embed/episode/' + SP + '1'],
        ['https://open.spotify.com/playlist/' + SP + '1/', 'spotify', 'playlist', 'https://open.spotify.com/embed/playlist/' + SP + '1'],
        ['https://open.spotify.com/album/' + SP + '1', 'spotify', 'album', 'https://open.spotify.com/embed/album/' + SP + '1'],
        ['https://open.spotify.com/intl-de/track/' + SP + '1?si=x', 'spotify', 'track', 'https://open.spotify.com/embed/track/' + SP + '1'],
        [VID, 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://youtube.com/watch?v=' + YT + '&t=30s', 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://m.youtube.com/watch?list=' + LIST + '&v=' + YT + '#t=5', 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://youtu.be/' + YT + '?si=abc', 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://www.youtube.com/shorts/' + YT, 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://www.youtube.com/live/' + YT, 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://www.youtube.com/embed/' + YT, 'youtube', 'video', 'https://www.youtube-nocookie.com/embed/' + YT],
        ['https://www.youtube.com/playlist?list=' + LIST, 'youtube', 'playlist', 'https://www.youtube-nocookie.com/embed/videoseries?list=' + LIST]];
    for (const [u, svc, kind, src] of yes) {
        const m = K.mediaOf(u); assert.ok(m, u); assert.deepEqual([m.svc, m.kind, m.src], [svc, kind, src], u); assert.match(m.src, EMBED);
        assert.equal(K.profileOf(u), '', 'never also an account: ' + u); assert.equal(K.okUrl(u), true);
    }
    /* nothing of the link but its id reaches the player's address: the query and the fragment are dropped */
    assert.ok(!/si=|t=30|#/.test(yes.map(y => K.mediaOf(y[0]).src).join(' ')));
});

test('look-alikes, redirects, user names in the address, other schemes and accounts are refused', () => {
    const no = [
        /* a look-alike host, a host with a user name, a port, another scheme, capitals */
        'https://open.spotify.com.evil.example/show/' + SP + '1', 'https://open.spotify.com@evil.example/show/' + SP + '1', 'https://lena@open.spotify.com/show/' + SP + '1', 'https://lena:pw@www.youtube.com/watch?v=' + YT,
        'https://evil.example/https://open.spotify.com/show/' + SP + '1', 'https://evil.example/?u=https://www.youtube.com/watch?v=' + YT, 'https://open.spotify.com:443/show/' + SP + '1', 'https://www.youtube.com:8443/watch?v=' + YT,
        'http://open.spotify.com/show/' + SP + '1', 'http://www.youtube.com/watch?v=' + YT, '//www.youtube.com/watch?v=' + YT, 'javascript:alert(1)//https://www.youtube.com/watch?v=' + YT, 'data:text/html,https://youtu.be/' + YT,
        'HTTPS://OPEN.SPOTIFY.COM/show/' + SP + '1', 'https://Open.Spotify.com/show/' + SP + '1', 'https://xopen.spotify.com/show/' + SP + '1', 'https://youtube.com.evil.example/watch?v=' + YT, 'https://www.youtube-nocookie.com.evil.example/embed/' + YT,
        'https://music.youtube.com/watch?v=' + YT, 'https://gaming.youtube.com/watch?v=' + YT, 'https://youtu.be.evil.example/' + YT, 'https://notyoutu.be/' + YT,
        /* a redirect, another path, a second id, an id of the wrong length or alphabet */
        'https://www.youtube.com/redirect?q=https%3A%2F%2Fevil.example&v=' + YT, 'https://www.youtube.com/redirect?v=' + YT, 'https://www.youtube.com/attribution_link?u=/watch?v=' + YT, 'https://www.youtube.com/watch/' + YT,
        'https://www.youtube.com/watch?v=' + YT + '&v=aaaaaaaaaaa', 'https://www.youtube.com/watch?v=' + YT + 'x', 'https://www.youtube.com/watch?v=short', 'https://www.youtube.com/watch?vv=' + YT, 'https://www.youtube.com/watch?list=' + LIST,
        'https://www.youtube.com/watch?v=' + YT + '"onload="x', 'https://www.youtube.com/watch?v=' + YT + '&x=<script>', 'https://www.youtube.com/watch?v=' + YT + ' ', ' https://www.youtube.com/watch?v=' + YT, 'https://www.youtube.com/watch?v=' + YT + '\n',
        'https://www.youtube.com/playlist?list=short', 'https://www.youtube.com/playlist?list=' + LIST + '&list=' + LIST, 'https://www.youtube.com/playlist?v=' + YT, 'https://youtu.be/' + YT + '/more', 'https://youtu.be/', 'https://www.youtube.com/shorts/' + YT + '/../x',
        'https://open.spotify.com/show/' + SP, 'https://open.spotify.com/show/' + SP + '12', 'https://open.spotify.com/show/' + SP.replace('L', '-') + '1', 'https://open.spotify.com/show/' + SP + '1/episodes', 'https://open.spotify.com/embed/show/' + SP + '1',
        'https://open.spotify.com/intl-de-evil/show/' + SP + '1', 'https://open.spotify.com/show/' + SP + '1?x=<b>', 'https://open.spotify.com/show/' + SP + '1\\@evil.example', 'https://open.spotify.com/shows/' + SP + '1', 'https://open.spotify.com/search/' + SP + '1',
        /* an account, a channel, an artist: not media, they stay network tiles */
        'https://www.youtube.com/@lenakocht', 'https://www.youtube.com/channel/UC0000000000Lena000000', 'https://www.youtube.com/c/lenakocht', 'https://www.youtube.com/user/lenakocht', 'https://open.spotify.com/user/lenakocht', 'https://open.spotify.com/artist/' + SP + '1',
        /* services without a player we use, and what is not an address */
        'https://www.tiktok.com/@lena.kocht/video/7000000000000000001', 'https://www.instagram.com/reel/Lena0000001/', 'https://vimeo.com/100000001', 'https://podcasts.apple.com/de/podcast/lena/id1000000001', 'https://soundcloud.com/lena/track',
        '', 'x', 'https://', 'https://www.youtube.com/', 'https://open.spotify.com/', 'https://www.youtube.com/watch?v=' + YT + '&' + 'a'.repeat(300)];
    for (const u of no) assert.equal(K.mediaOf(u), null, JSON.stringify(u));
    for (const v of [null, undefined, 0, {}, [], ['https://youtu.be/' + YT], { toString: () => 'https://youtu.be/' + YT }]) assert.equal(K.mediaOf(v), null);
    /* the rule is written with whole-string patterns and the two hosts once; nothing is fetched or looked up for it */
    const f = code(between(core, '    const Q = ', '    /* "@lena.cooks" for an account link'));
    assert.match(f, /new RegExp\('\^https:\/\/open\\\\\.spotify\\\\\.com\//); assert.equal((f.match(/\$'\)/g) || []).length, 3, 'three patterns, each anchored at both ends');
    assert.ok(!/fetch\(|XMLHttpRequest|new URL\(|oembed|\.json|import\(/.test(f)); assert.equal((code(core).match(/youtube-nocookie\.com/g) || []).length, 1); assert.equal((code(core).match(/open\.spotify\.com\/embed\//g) || []).length, 1);
    assert.ok(!/oembed|ytimg|i\.scdn\.co|googlevideo|api\.spotify\.com|youtube\.com\/iframe_api/.test(code(core) + code(pp)), 'no thumbnail host, no lookup service, no player script of ours');
});

test('the page: such a link is a button that opens its preview; a channel stays a network tile; no frame anywhere before the tap', () => {
    for (const l of ['en', 'de', 'es']) for (const w of [320, 390, 820, 1440]) {
        const d = page(kit(), l, w), S = d.B.slots, all = [S.high].concat(S.mid, S.small, S.more), med = all.filter(x => x.mk);
        assert.deepEqual(med.map(x => [x.t, x.mk, x.media.svc, x.media.kind]), [['Dinner in 20 minutes', 'play:0', 'spotify', 'episode'], ['How I cut an onion', 'play:1', 'youtube', 'video'], ['My podcast', 'play:2', 'spotify', 'show'], ['All my videos', 'play:3', 'youtube', 'playlist']]);
        /* the tile: a button, same face as before with the play mark; the label says what a tap does */
        assert.match(d.html, new RegExp('<button type="button" class="pb-t pb-(mid|small) pb-k-podcast pb-med[^"]*" data-pb="open" data-k="play:0" aria-expanded="false" aria-label="' + K.esc(K.t('playOpenA', l, { s: 'Dinner in 20 minutes. Episode 12 of my podcast' })) + '">'));
        assert.match(d.html, /<button type="button" class="pb-t pb-(mid|small) pb-k-youtube pb-med[^"]*" data-pb="open" data-k="play:1" aria-expanded="false" aria-label="[^"]+"><i class="pb-th" aria-hidden="true"><svg[\s\S]*?<\/svg><\/i><i class="pb-play" aria-hidden="true">/);
        assert.ok(!/href="https:\/\/(open\.spotify\.com\/episode|www\.youtube\.com\/watch)/.test(d.html), 'the tile itself does not leave the page');
        /* the channel and the account are network tiles and open with one tap, as before */
        assert.match(d.html, /<a class="pb-t pb-soc pb-k-youtube[^"]*" href="https:\/\/www\.youtube\.com\/@lenakocht" target="_blank" rel="noopener nofollow"/); assert.match(d.html, /<a class="pb-t pb-soc pb-k-instagram[^"]*" href="https:\/\/www\.instagram\.com\/lena\.kocht"/);
        /* every other link still opens with one tap */
        for (const u of ['https://lena-kocht.example/', 'https://lena-kocht.example/newsletter', 'https://lena-kocht.example/shop']) assert.ok(d.html.includes('href="' + u + '" target="_blank" rel="noopener nofollow"'), u);
        /* the page and every panel it can open: no frame, no player address, nothing that asks the other company for anything */
        const boxes = ['play:0', 'play:1', 'play:2', 'play:3', 'more'].map(k => K.boxHTML(d.B, k, { l })); for (const b of boxes) assert.ok(b.length > 100);
        const everything = d.html + boxes.join('');
        assert.ok(!/<iframe|<embed|<object|<video|<audio|<script|<link|srcdoc|\/embed\/|youtube-nocookie|ytimg|scdn/.test(everything));
        assert.deepEqual([...everything.matchAll(/<img [^>]*src="([^"]*)"/g)].map(m => m[1]), [], 'and no picture from them either');
        for (const m of everything.matchAll(/(?:src|href|action|poster|data)="(https?:[^"]*)"/g)) assert.ok(/^https:\/\/(lena-kocht\.example|agentur\.example|walk\.example|open\.spotify\.com\/(episode|show)\/|www\.youtube\.com\/(watch\?v=|playlist\?list=|@lenakocht)|www\.instagram\.com\/lena\.kocht)/.test(m[1]), m[1]);
    }
    /* an ordinary tile's slot has the keys it had */
    const S = page(kit()).B.slots; assert.deepEqual(Object.keys(S.high), ['kind', 't', 's', 'u', 'icon', 'pic', 'g', 'ad', 'play']); assert.deepEqual(Object.keys(S.mid[0]), ['kind', 't', 's', 'u', 'icon', 'pic', 'g', 'ad', 'play', 'media', 'mk', 'own']);
    /* a link with things inside opens its own box (as before), even when its address is a video; the things in it are plain links */
    const k2 = { v: 1, links: [{ t: 'Videos', u: VID, c: [{ t: 'Onion', u: 'https://youtu.be/' + YT }, { t: 'Shop', u: 'https://lena-kocht.example/shop' }] }, { t: 'Episode', u: EP }] }, d2 = page(k2);
    assert.match(d2.html, /data-pb="open" data-k="in:0"/); assert.ok(!/data-k="play:1"/.test(d2.html)); assert.match(d2.html, /data-k="play:0"[^>]*aria-label="Episode/);
    const inb = K.boxHTML(d2.B, 'in:0', { l: 'en' }); assert.match(inb, /<a class="pb-t pb-soc pb-chan pb-int[^"]*" href="https:\/\/youtu\.be\/Lena0000001" target="_blank"/); assert.ok(!/data-pb="open"|<iframe/.test(inb));
    /* a key that is not a preview of this page opens nothing */
    for (const key of ['play:9', 'play:', 'play:x', 'play:0 ', 'play:-1']) assert.equal(K.boxHTML(d2.B, key, { l: 'en' }), '');
});

test('the preview panel: our own header, the stage with "Play here", the line about loading, the button to the service', () => {
    const P = n => 'https://vnfwmifmsfecascwaody.supabase.co/storage/v1/object/public/media/00000000-0000-4000-8000-00000000c0c0/link-abcd' + String(n).padStart(4, '0') + '.jpg';
    const k = kit(); k.links[1].p = P(2); k.links[2].ad = true;
    const d = page(K.clean(k, { uid: '00000000-0000-4000-8000-00000000c0c0' }).kit, 'en'), b = K.boxHTML(d.B, 'play:0', { l: 'en' }), noSvg = h => h.replace(/<svg[\s\S]*?<\/svg>/g, 'S');
    assert.equal(noSvg(b), '<div class="pb-box pb-mbox pb-k-podcast" role="group" aria-label="Dinner in 20 minutes" data-back-layer><div class="pb-bh"><i class="pb-bhi has-pic" aria-hidden="true">S<img class="pb-pic pb-lp" alt="" loading="lazy" decoding="async" src="' + P(2) + '"></i><b>Dinner in 20 minutes</b>' +
        '<button type="button" class="pb-x" data-pb="close" data-no-bx aria-label="Close">S</button></div>' +
        '<div class="pb-media"><p class="pb-mline">Episode 12 of my podcast</p>' +
        '<div class="pb-stage pb-st-spotify pb-st-episode has-pic"><img class="pb-bg pb-lp" alt="" loading="lazy" decoding="async" src="' + P(2) + '"><button type="button" class="pb-playb" data-pb="play"><i aria-hidden="true">S</i><span>Play here</span></button></div>' +
        '<p class="pb-mnote" aria-live="polite">Nothing is loaded from Spotify until you tap Play here.</p>' +
        '<a class="pb-mopen" href="' + EP + '?si=abc" target="_blank" rel="noopener nofollow" aria-label="Open in Spotify (opens in a new tab)"><i aria-hidden="true">S</i><span>Open in Spotify</span><i class="pb-mout" aria-hidden="true">S</i></a></div></div>');
    /* the video: no line of the person's own, the Ad tag where the link is tagged, YouTube's names */
    const v = noSvg(K.boxHTML(d.B, 'play:1', { l: 'en' }));
    assert.match(v, /<div class="pb-media"><p class="pb-mline"><em class="pb-ad"[^>]*>Ad<\/em><\/p><div class="pb-stage pb-st-youtube pb-st-video"><button type="button" class="pb-playb" data-pb="play">/); assert.match(v, /Nothing is loaded from YouTube until you tap Play here\./);
    assert.match(v, /<a class="pb-mopen" href="https:\/\/www\.youtube\.com\/watch\?v=Lena0000001" target="_blank" rel="noopener nofollow" aria-label="Open in YouTube \(opens in a new tab\)">/);
    /* the person's words are written as text */
    const x = page({ v: 1, links: [{ t: 'A <b>"video"</b>', s: '<img src=x onerror=1>', u: VID }] }), xb = K.boxHTML(x.B, 'play:0', { l: 'en' }); assert.ok(!/<b>"video"|<img src=x/.test(x.html + xb)); assert.match(xb, /A &lt;b&gt;&quot;video&quot;&lt;\/b&gt;/);
    /* three languages, and each says the same three things */
    const W = { en: ['Play here', 'Open in Spotify', 'Nothing is loaded from Spotify until you tap Play here.', 'The player comes from Spotify.'], de: ['Hier abspielen', 'In Spotify öffnen', 'Von Spotify wird erst etwas geladen, wenn du auf „Hier abspielen“ tippst.', 'Der Player kommt von Spotify.'],
        es: ['Reproducir aquí', 'Abrir en Spotify', 'No se carga nada de Spotify hasta que tocas «Reproducir aquí».', 'El reproductor es de Spotify.'] };
    for (const l of ['en', 'de', 'es']) {
        const h = K.boxHTML(page(kit(), l).B, 'play:0', { l }); for (const s of W[l].slice(0, 3)) assert.ok(h.includes('>' + s + '<'), l + ': ' + s);
        assert.equal(K.playerHTML(page(kit(), l).B, 'play:0', { l }).note, W[l][3]); assert.ok(W[l][2].includes(W[l][0]), 'the line names the button by its own words');
        for (const key of ['playHere', 'openIn', 'playNote', 'playFrom', 'playOpenA', 'playerT']) { const s = K.t(key, l, { s: 'X', t: 'Y' }); assert.ok(s && !/[{}\u2014\u2013]/.test(s), key); }
    }
    assert.equal(new Set(['en', 'de', 'es'].map(l => K.t('playHere', l))).size, 3); assert.equal(new Set(['en', 'de', 'es'].map(l => K.t('playNote', l, { s: 'X' }))).size, 3);
});

test('the frame the tap makes: lazy, named, no referrer beyond the origin, sandboxed, allowed only to play', () => {
    const d = page(kit()), a = K.playerHTML(d.B, 'play:0', { l: 'en' }), b = K.playerHTML(d.B, 'play:1', { l: 'en' }), c = K.playerHTML(d.B, 'play:3', { l: 'de' });
    const SB = 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-presentation';
    assert.equal(a.html, '<iframe class="pb-player" src="https://open.spotify.com/embed/episode/' + SP + '1" title="Spotify player: Dinner in 20 minutes" loading="lazy" referrerpolicy="no-referrer" sandbox="' + SB + '" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>');
    assert.equal(b.html, '<iframe class="pb-player" src="https://www.youtube-nocookie.com/embed/' + YT + '?autoplay=1&amp;playsinline=1" title="YouTube player: How I cut an onion" loading="lazy" referrerpolicy="strict-origin" sandbox="' + SB + '" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>');
    assert.match(c.html, /src="https:\/\/www\.youtube-nocookie\.com\/embed\/videoseries\?list=PL0000000000Lena01&amp;autoplay=1&amp;playsinline=1" title="YouTube-Player: All my videos"/);
    assert.equal(a.title, 'Spotify player: Dinner in 20 minutes'); assert.equal(b.svc, 'youtube');
    /* the sandbox lets the frame do nothing to this page: no top navigation, no forms, no downloads, no modals, no pointer lock */
    for (const p of [a, b, c]) { assert.ok(!/allow-top-navigation|allow-forms|allow-downloads|allow-modals|allow-pointer-lock|allow-storage-access/.test(p.html)); assert.ok(!/camera|microphone|geolocation|payment|clipboard|display-capture|\*/.test(p.html.match(/ allow="([^"]*)"/)[1])); }
    /* the address is derived again from the link when the frame is made: a slot that was changed meanwhile cannot name another one */
    const t1 = page(kit()); t1.B.slots.mid.concat(t1.B.slots.small).find(x => x.mk === 'play:0').media.src = 'https://evil.example/x'; assert.match(K.playerHTML(t1.B, 'play:0', {}).html, /src="https:\/\/open\.spotify\.com\/embed\/episode\//);
    const t2 = page(kit()); t2.B.slots.mid.concat(t2.B.slots.small).find(x => x.mk === 'play:0').u = 'https://evil.example/episode/' + SP + '1'; assert.equal(K.playerHTML(t2.B, 'play:0', {}), null);
    for (const key of ['more', 'codes', 'in:0', 'net:youtube', 'play:9', '', null, undefined]) assert.equal(K.playerHTML(d.B, key, {}), null); assert.equal(K.playerHTML(null, 'play:0', {}), null);
    /* a title with markup in it is an attribute value, nothing more */
    const x = page({ v: 1, links: [{ t: '"><script>x</script>', u: VID }] }); assert.ok(!/<script/.test(K.playerHTML(x.B, 'play:0', { l: 'en' }).html));
    /* every address a frame can get */
    for (const p of [a, b, c]) assert.match(p.src.replace(/[?&]autoplay=1&playsinline=1$/, ''), EMBED);
});

test('only the tap on "Play here" makes the frame; it is not taken away by a redraw; closing the panel stops it', () => {
    const P = code(pp);
    /* one place asks the core for a frame, and it is reached from the click on [data-pb="play"] only */
    assert.equal((P.match(/playerHTML\(/g) || []).length, 1); assert.equal((P.match(/playHere\(/g) || []).length, 2, 'its definition and the one call');
    assert.match(P, /else if \(a === 'play'\) playHere\(st, b\);/); assert.ok(!/createElement\('iframe'\)|<iframe|\.src\s*=\s*['"]https/.test(P)); assert.ok(!/youtube|spotify/i.test(P), 'the page\'s script names no service');
    /* run it against stand-ins */
    const src = between(pp, '    function playHere(st, b) {', '    /* the player\'s panel is gone');
    const mk = (key) => {
        const cl = new Set(['pb-stage', 'has-pic']), attrs = {}, note = { textContent: 'before', getBoundingClientRect: () => ({ height: 32.4 }), style: {} }; let focused = 0;
        const stage = { innerHTML: '<button class="pb-playb" data-pb="play"></button>', classList: { add: c => cl.add(c), remove: c => cl.delete(c), has: c => cl.has(c) }, setAttribute: (k, v) => { attrs[k] = v; }, focus: () => { focused++; }, querySelector: s => (s === 'iframe' && /<iframe/.test(stage.innerHTML) ? {} : null) };
        const w = { getAttribute: k => (k === 'data-k' ? key : null), querySelector: s => (s === '.pb-mnote' ? note : null) }, b = { closest: s => (s === '.pb-drop' ? w : s === '.pb-stage' ? stage : null) };
        return { stage, note, attrs, cl, b, focused: () => focused };
    };
    const playHere = new Function('KC', 'lang', src + '\nreturn playHere;')(() => K, () => 'en'), st = { B: page(kit()).B };
    const one = mk('play:1'); assert.ok(!/<iframe/.test(one.stage.innerHTML)); assert.equal(playHere(st, one.b), true);
    assert.match(one.stage.innerHTML, /^<iframe class="pb-player" src="https:\/\/www\.youtube-nocookie\.com\/embed\/Lena0000001\?autoplay=1&amp;playsinline=1"/); assert.ok(!/pb-playb/.test(one.stage.innerHTML), 'the button gave way to the player');
    assert.equal(one.note.textContent, 'The player comes from YouTube.'); assert.ok(one.cl.has('is-on') && !one.cl.has('has-pic'));
    assert.equal(one.note.style.minHeight, '32.4px', 'the line keeps its height (two lines on a narrow phone): nothing under it moves');
    /* the focus goes to the stage (a named group), not into the other company's frame: Escape keeps closing the panel */
    assert.deepEqual(one.attrs, { role: 'group', 'aria-label': 'YouTube player: How I cut an onion', tabindex: '-1' }); assert.equal(one.focused(), 1);
    const html = one.stage.innerHTML; assert.equal(playHere(st, one.b), false, 'a second tap makes no second frame'); assert.equal(one.stage.innerHTML, html);
    /* a panel that is no preview, a page without its layout, a button outside a stage: nothing */
    const other = mk('more'); assert.equal(playHere(st, other.b), false); assert.ok(!/<iframe/.test(other.stage.innerHTML)); assert.equal(other.note.textContent, 'before');
    assert.equal(playHere({ B: null }, mk('play:1').b), false); assert.equal(playHere(st, { closest: () => null }), false);
    /* a redraw while a player is in an open panel waits (it would stop what the person is listening to) ... */
    const paint = between(pp, '    function paint(st) {', "        if (st.feed) {");
    assert.match(paint, /if \(playing\(st\)\) \{ st\.held = 1; return; \}/); assert.ok(paint.indexOf('if (playing(st))') < paint.indexOf('dropBox(st)'), 'before anything is taken out of the page');
    assert.match(P, /function playing\(st\) \{ try \{ return !!\(alive\(st\) && \(\(st\.boxW && st\.boxW\.querySelector\('iframe\.pb-player'\)\) \|\| \(st\.boxInW && st\.boxInW\.querySelector\('iframe\.pb-player'\)\)\)\); \} catch \(e\) \{ return false; \} \}/);
    /* ... and happens once that panel is gone: closed (fold) or replaced under the same row (openBox) */
    assert.match(P, /function unheld\(st\) \{ if \(st\.held && !playing\(st\)\) \{ st\.held = 0; setTimeout\(\(\) => \{ if \(!playing\(st\)\) paint\(st\); \}, reduced\(\) \? 200 : 400\); \} \}/);
    assert.match(between(pp, '    function fold(st, to, o) {', '\n    }\n'), /unheld\(st\);/); assert.match(between(pp, '    function openBox(st, key, from, quiet) {', '        const w = D.createElement'), /here\.remove\(\); unheld\(st\); \}/);
    /* closing the panel takes the frame out at once, before the fold's motion: the sound stops with the tap */
    const un = between(pp, '    function unplace(w, o) {', '        const done = ');
    assert.match(un, /for \(const f of w\.querySelectorAll\('iframe\.pb-player'\)\) f\.remove\(\);/);
    /* nothing here starts by itself: no timer, no observer, no load handler makes a player */
    assert.ok(!/setTimeout|setInterval|IntersectionObserver|addEventListener/.test(src));
});

test('the stage has its size before the player arrives; buttons are rounded rectangles with readable words', () => {
    const M = code(between(css, '/* ---- 25 Dec 2026: a preview for podcast and video', '/* more contrast asked for'));
    assert.match(M, /\.pb-stage \{ position: relative; display: grid; place-items: center; width: 100%; aspect-ratio: 16 \/ 9; overflow: hidden;/);
    assert.match(M, /\.pb-st-spotify \{ aspect-ratio: auto; height: 152px; \}/); assert.match(M, /\.pb-st-spotify\.pb-st-playlist, \.pb-st-spotify\.pb-st-album \{ height: 352px; \}/);
    assert.match(M, /\.pb-player \{ position: absolute; inset: 0; z-index: 3; width: 100%; height: 100%; border: 0;/, 'the player fills the stage and cannot change its size');
    assert.match(M, /\.pb-playb \{[^}]*min-height: 52px;[^}]*border-radius: 16px;/); assert.match(M, /\.pb-mopen \{[^}]*min-height: 48px;[^}]*border-radius: 14px;/);
    assert.ok(!/border-radius: (50%|999px|9999px)/.test(M), 'no circle'); assert.ok(!/animation|@keyframes|filter: blur|backdrop-filter/.test(M));
    assert.match(M, /\.pb-mnote \{[^}]*font-size: 12px;[^}]*color: #d5dbe0; \}/);
    /* "Play here" is dark ink on the tile's own colour: 4.5:1 on every colour a tile can have */
    const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    assert.match(M, /\.pb-playb \{[^}]*background: var\(--pb-k, #5eead4\); color: #0b0b0b;/);
    /* my Feed's Links tab: the Feed's own button rule (an id selector) must not turn the words white on the bright button */
    assert.match(M, /#cmPaneChat \.pb-feedlinks \.pb-playb \{ color: #0b0b0b; font-size: 16px; font-weight: 800; \}/); assert.match(read('community-chat.css'), /#cmPaneChat\[data-spirit-chat\] button:where\(:not\(\.tol-ov button\)\)\{font:inherit;color:inherit;/);
    const cols = [...code(css).matchAll(/\{ --pb-k: (#[0-9a-f]{6}); --pb-k2: #[0-9a-f]{6}; \}/g)].map(m => m[1]); assert.ok(cols.length >= 15);
    for (const c of cols.concat(['#5eead4'])) assert.ok(ratio(hex('#0b0b0b'), hex(c)) >= 4.5, c + ': ' + ratio(hex('#0b0b0b'), hex(c)).toFixed(2));
    /* more contrast and forced colours keep the stage's and the buttons' edges; hover is one brightening */
    assert.match(code(css), /\.pb-tray, \.pb-c, \.pb-t, \.pb-box, \.pb-hq, \.pb-th, \.pb-code, \.pb-stage, \.pb-mopen \{ border: 1px solid CanvasText; \}\s+\.pb-playb \{ border: 1px solid ButtonText; \}/);
    assert.match(code(css), /\.pb-soc \.pb-big, \.pb-stage, \.pb-mopen \{ border-color: rgba\(255,255,255,\.78\); \}/); assert.match(code(css), /\.pb-playb:hover \{ filter: brightness\(1\.08\); \}/);
});

test('no policy of the two pages blocks the two player hosts', () => {
    /* 25 Dec 2026: neither the app nor the visitor page carries a Content-Security-Policy, so nothing had to be added. If one is ever
       added, it must name exactly these two frame hosts, or the players stop loading. */
    for (const f of ['index.html', 'u/index.html']) {
        const m = /<meta[^>]+http-equiv=["']Content-Security-Policy["'][^>]*>/i.exec(read(f));
        if (m) { assert.match(m[0], /frame-src[^;"]*https:\/\/open\.spotify\.com/, f); assert.match(m[0], /frame-src[^;"]*https:\/\/www\.youtube-nocookie\.com/, f); }
        else assert.ok(true);
    }
    /* the service worker does not handle other hosts' requests in a way that would touch the frames: it never names them */
    assert.ok(!/spotify|youtube/i.test(read('sw.js')));
});

test('the privacy page names the two players and the tap, in all three languages', () => {
    /* 25 Dec 2026: a player of another company on our page belongs in "Services we use". The button's words there are the
       button's words on the page. */
    const pv = read('privacy.html');
    for (const [name, btn] of [['Spotify and YouTube players', 'Play here'], ['Player von Spotify und YouTube', 'Hier abspielen'], ['Reproductores de Spotify y YouTube', 'Reproducir aquí']]) {
        const at = pv.indexOf('<li><b>' + name + '</b>'); assert.ok(at > 0, name);
        const li = pv.slice(at, pv.indexOf('</li>', at));
        assert.ok(li.includes('<b>' + btn + '</b>') && core.includes("'" + btn + "'"), btn);
        assert.ok(li.includes('youtube-nocookie.com') && /IP/.test(li), name + ': host and IP address');
    }
});

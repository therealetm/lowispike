/* LOWiSPIKE · chat-post-save.js (22 Nov 2026, Emmanuel: "when you click on the image ... there should be a save photo button that
   saves not just the picture, but the picture with the text on the image" and "if they want to save someone else's picture into that
   saved folder, when they click on the image, next to the download button should be the save button").
   community-chat.js mealDetail() opens the meal details panel and calls LowiChatPost.attach(panel, post). This adds two buttons at the
   top of that panel:
     - Foto speichern: the post drawn as one 1080x1920 picture (photo filling the frame, the poster's own words big in the middle,
       name with the spike pill, the numbers line), no watermark, no time. It is drawn as soon as the panel opens, so the tap can hand
       it straight to the phone's share sheet (iPhone: "Save Image"); where sharing files is not possible it downloads.
     - Speichern: keeps the post in My posts > Saved (on this phone, key lowi.chatSaved.v1; index.html listSheet reads LowiChatPost.saved()).
   Pure helpers (wrap, fileName) are exported for the tests. */
(function (W) {
    'use strict';
    const KEY = 'lowi.chatSaved.v1', MAX = 200;
    function fileName(now) { const d = new Date(+now || Date.now()), p = n => (n < 10 ? '0' : '') + n; return 'lowispike-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.jpg'; }
    /* split text into lines that fit width (measure(text) -> px), at most max lines, the last one ending in … when cut */
    function wrap(text, width, measure, max) {
        const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean), lines = [];
        let cur = '';
        for (let i = 0; i < words.length; i++) {
            const t = cur ? cur + ' ' + words[i] : words[i];
            if (measure(t) <= width || !cur) { cur = t; continue; }
            lines.push(cur); cur = words[i];
            if (lines.length === max) { let last = lines[max - 1]; while (last && measure(last + '…') > width) last = last.replace(/\s*\S+$/, ''); lines[max - 1] = (last || lines[max - 1]) + '…'; return lines; }
        }
        if (cur) lines.push(cur);
        return lines.slice(0, max);
    }
    /* 20 Dec 2026: the share picture's pure helpers (LowiMealShare); its drawing is below and needs a page */
    const ML = { en: { kcal: 'kcal', protein: 'protein', net: 'net carbs', open: 'Hold the picture to save it' }, de: { kcal: 'kcal', protein: 'Eiweiß', net: 'Netto-KH', open: 'Bild gedrückt halten zum Speichern' }, es: { kcal: 'kcal', protein: 'proteína', net: 'carbohidratos netos', open: 'Mantén pulsada la imagen para guardarla' } };
    const ml = (k, l) => (ML[l] || ML.en)[k];
    function slug(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'meal'; }
    function shareName(title, now) { const d = new Date(+now || Date.now()), p = n => (n < 10 ? '0' : '') + n; return 'lowispike-' + slug(title) + '-' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.jpg'; }
    const linkText = link => String(link || '').replace(/^https?:\/\//, '').replace(/\/$/, '') || 'lowispike.com';
    /* the numbers line: about kcal, protein, net carbs (only those stored) */
    function numsLine(md, l) {
        const t = md && md.total; if (!t) return '';
        const A = W && W.LowiAmpel, k0 = +t.kcal || 0, k = A ? A.kcal(md) : k0 >= 100 ? Math.round(k0 / 10) * 10 : Math.round(k0), out = [];
        if (k > 0) out.push('\u2248 ' + k + ' ' + ml('kcal', l));
        if (t.protein > 0) out.push(Math.round(t.protein) + ' g ' + ml('protein', l));
        const net = md.net != null ? md.net : (t.carbs != null ? Math.max(0, Math.round(t.carbs - (t.fiber || 0))) : null);
        if (net != null) out.push(Math.round(net) + ' g ' + ml('net', l));
        return out.join('  \u00b7  ');
    }
    const api = { fileName, wrap, KEY, shareName, linkText, numsLine, slug };
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (!W || !W.document || W.LowiChatPost) return;
    const D = W.document;
    const lang = () => { const l = String((D.documentElement.lang || 'en')).slice(0, 2); return l === 'de' || l === 'es' ? l : 'en'; };
    const T = { edit: { en: 'Text on screen', de: 'Text aufs Bild', es: 'Texto en pantalla' }, editPh: { en: 'Write your text on screen…', de: 'Schreib deinen Text aufs Bild…', es: 'Escribe tu texto…' }, done: { en: 'Done', de: 'Fertig', es: 'Listo' }, editFail: { en: 'Could not save the text. Check your connection.', de: 'Text nicht gespeichert. Prüf deine Verbindung.', es: 'No se pudo guardar el texto.' }, savePhoto: { en: 'Save photo', de: 'Foto speichern', es: 'Guardar foto' }, save: { en: 'Save', de: 'Speichern', es: 'Guardar' }, saved: { en: 'Saved', de: 'Gespeichert', es: 'Guardado' },
        wait: { en: 'One moment…', de: 'Einen Moment…', es: 'Un momento…' }, fail: { en: 'Could not save the photo. Try again.', de: 'Foto konnte nicht gespeichert werden. Versuch es nochmal.', es: 'No se pudo guardar la foto. Inténtalo de nuevo.' } };
    const t = k => T[k][lang()];
    function list() { try { const a = JSON.parse(W.localStorage.getItem(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function store(a) { try { W.localStorage.setItem(KEY, JSON.stringify(a.slice(0, MAX))); } catch (e) {} }
    function isSaved(id) { return list().some(x => x.id === id); }
    function toggle(p) { const a = list(), i = a.findIndex(x => x.id === p.id); if (i < 0 && gone.has(p.id)) { a.unshift(gone.get(p.id)); gone.delete(p.id); } /* a meal kept on this phone, saved again */ else if (i >= 0) { if (a[i].local) gone.set(p.id, a[i]); a.splice(i, 1); } else a.unshift({ id: p.id, src: p.src, by: p.by, caption: p.caption, label: p.label, nums: p.nums, ts: p.ts, at: Date.now() }); store(a); try { W.dispatchEvent(new CustomEvent('lowi:chat-saved')); } catch (e) {} return i < 0; }
    function remove(id) { const e = list().find(x => x.id === id); store(list().filter(x => x.id !== id)); if (e && e.local) { gone.set(id, e); full('delete', id); } }
    /* 28 Dec 2026, "Save meal to profile" in the stats popup (community-chat.js popSave): a meal kept without sharing it. It sits in the
       same Saved list with what the scan read (md, lvl, the recipe once it is written), marked local: the picture never leaves this
       phone. The list carries a small preview; the full photo is in IndexedDB (DB2) and takes its place as soon as it is read. */
    const DB2 = 'lowi-saved-meals', ST2 = 'photos', KEEP = 60, urls = new Map(), gone = new Map();
    function full(op, id, blob) {
        return new Promise(ok => {
            try {
                const rq = W.indexedDB.open(DB2, 1); rq.onupgradeneeded = () => { try { rq.result.createObjectStore(ST2); } catch (e) {} }; rq.onerror = () => ok(null);
                rq.onsuccess = () => { try { const tx = rq.result.transaction(ST2, op === 'get' ? 'readonly' : 'readwrite'), s = tx.objectStore(ST2), r = op === 'put' ? s.put(blob, id) : op === 'delete' ? s.delete(id) : s.get(id); tx.oncomplete = () => { ok(op === 'get' ? r.result || null : true); rq.result.close(); }; tx.onerror = tx.onabort = () => { ok(null); rq.result.close(); }; } catch (e) { ok(null); } };
            } catch (e) { ok(null); }
        });
    }
    async function keepMeal(m) {
        if (!m || !m.id || !m.preview) return false;
        const a = list().filter(x => x.id !== m.id), old = a.filter(x => x.local).slice(KEEP - 1); old.forEach(x => full('delete', x.id));
        const e = { id: String(m.id), src: m.preview, by: m.by || '', caption: '', label: m.title || '', title: m.title || '', lvl: m.lvl || '', md: m.md || null, nums: '', ts: Date.now(), at: Date.now(), local: 1 };
        try { W.localStorage.setItem(KEY, JSON.stringify([e].concat(a.filter(x => old.indexOf(x) < 0)).slice(0, MAX))); } catch (x) { return false; }
        if (m.blob && await full('put', e.id, m.blob)) { try { urls.set(e.id, URL.createObjectURL(m.blob)); } catch (x) {} }
        try { W.dispatchEvent(new CustomEvent('lowi:chat-saved')); } catch (x) {}
        return isSaved(e.id);
    }
    function keepRecipe(id, rec) { const a = list(), e = a.find(x => x.id === id); if (!e || !rec) return false; e.rec = { title: String(rec.title || ''), ing: (rec.ing || []).slice(0, 14), steps: (rec.steps || []).slice(0, 10) }; if (rec.own) e.rec.own = true; store(a); return true; }
    /* 2 Jan 2027: a meal kept on this phone was edited (meal-edit.js) */
    function change(id, o) { const a = list(), e = a.find(x => x.id === id && x.local); if (!e) return false; e.title = e.label = String(o.title || e.title || ''); if (o.lvl) e.lvl = o.lvl; if (o.md) e.md = o.md; store(a); if (o.rec) keepRecipe(id, o.rec); try { W.dispatchEvent(new CustomEvent('lowi:chat-saved')); } catch (x) {} return true; }
    /* the list as the page shows it: a local meal with its full photo when that is already read */
    function shown() { return list().map(x => (x.local && urls.has(x.id) ? Object.assign({}, x, { src: urls.get(x.id) }) : x)); }
    async function load() { let n = 0; for (const x of list()) if (x.local && !urls.has(x.id)) { const b = await full('get', x.id); if (b) { try { urls.set(x.id, URL.createObjectURL(b)); n++; } catch (e) {} } } if (n) try { W.dispatchEvent(new CustomEvent('lowi:chat-saved')); } catch (e) {} return n; }
    /* the post drawn as one picture */
    function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
    async function render(p) {
        const img = await loadImg(p.src), Wd = 1080, Ht = 1920, c = D.createElement('canvas'); c.width = Wd; c.height = Ht;
        const g = c.getContext('2d'), s = Math.max(Wd / img.naturalWidth, Ht / img.naturalHeight), w = img.naturalWidth * s, h = img.naturalHeight * s;
        g.fillStyle = '#05070c'; g.fillRect(0, 0, Wd, Ht); g.drawImage(img, (Wd - w) / 2, (Ht - h) / 2, w, h);
        let gr = g.createLinearGradient(0, Ht * 0.55, 0, Ht); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.72)'); g.fillStyle = gr; g.fillRect(0, Ht * 0.55, Wd, Ht * 0.45);
        const F = '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 18; g.shadowOffsetY = 3;
        if (p.caption) { g.font = '700 74px ' + F; const ls = wrap(p.caption, Wd - 160, x => g.measureText(x).width, 5), lh = 90, y0 = Ht * 0.46 - (ls.length - 1) * lh / 2; ls.forEach((l, i) => g.fillText(l, Wd / 2, y0 + i * lh)); }
        g.textAlign = 'left'; g.shadowBlur = 10; const x0 = 56; let y = Ht - 150;
        g.font = '700 50px ' + F; const nm = String(p.by || ''); g.fillText(nm, x0, y);
        if (p.label) {
            const nw = g.measureText(nm).width; g.font = '600 36px ' + F; const lw = g.measureText(p.label).width, px = x0 + nw + 22, bw = lw + 78, bh = 58;
            g.shadowBlur = 0; g.fillStyle = 'rgba(255,255,255,.18)'; g.strokeStyle = 'rgba(255,255,255,.42)'; g.lineWidth = 2; const r = bh / 2, by = y - bh / 2; g.beginPath(); g.moveTo(px + r, by); g.arcTo(px + bw, by, px + bw, by + bh, r); g.arcTo(px + bw, by + bh, px, by + bh, r); g.arcTo(px, by + bh, px, by, r); g.arcTo(px, by, px + bw, by, r); g.closePath(); g.fill(); g.stroke(); g.shadowColor = p.lvl === 'high' ? '#ff5a4a' : p.lvl === 'mid' ? '#e6c98a' : '#3ee07a'; g.shadowBlur = 16;
            g.fillStyle = p.lvl === 'high' ? '#f0a08a' : p.lvl === 'mid' ? '#e6c98a' : '#5fd37a'; g.beginPath(); g.arc(px + 30, y, 9, 0, Math.PI * 2); g.fill();
            g.shadowBlur = 6; g.shadowColor = 'rgba(0,0,0,.4)'; g.fillStyle = '#fff'; g.fillText(p.label, px + 52, y + 1);
        }
        /* 22 Nov 2026 (Emmanuel: "leave out the calories, protein and net ... it could be wrong"): name and insulin check only */
        if (false && p.nums) { g.shadowBlur = 10; g.font = '500 40px ' + F; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText(wrap(p.nums, Wd - 112, x => g.measureText(x).width, 1)[0] || '', x0, y + 72); }
        return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.92));
    }
    async function share(blob) {
        const f = new File([blob], fileName(), { type: 'image/jpeg' });
        if (W.navigator.canShare && W.navigator.canShare({ files: [f] }) && W.navigator.share) { try { await W.navigator.share({ files: [f] }); return true; } catch (e) { if (e && e.name === 'AbortError') return true; } }
        const u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); return true;
    }
    function toast(m) { try { if (W.LowiR2 && W.LowiR2.toast) return W.LowiR2.toast(m); } catch (e) {} }
    const ICON = { dl: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>', bm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z"/></svg>', ed: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>' };
    function attach(ov, p) {
        if (!ov || !p || !p.src) return;
        const sh = ov.querySelector('.r2-sh') || ov; if (sh.querySelector('.cps-acts')) return;
        const box = D.createElement('div'); box.className = 'cps-acts';
        box.innerHTML = '<button type="button" class="cps-b" data-cps="photo">' + ICON.dl + '<span>' + t('savePhoto') + '</span></button>' +
            '<button type="button" class="cps-b" data-cps="save" aria-pressed="' + isSaved(p.id) + '">' + ICON.bm + '<span>' + t(isSaved(p.id) ? 'saved' : 'save') + '</span></button>' +
            (p.edit ? '<button type="button" class="cps-b" data-cps="edit">' + ICON.ed + '<span>' + t('edit') + '</span></button><form class="cps-edit" hidden><input maxlength="140" enterkeyhint="done" autocomplete="off"><button type="submit" class="cps-b cps-pri">' + t('done') + '</button></form>' : '');
        const hd = sh.querySelector('.r2-hd, .md-hd, h2'); if (hd && hd.parentNode) hd.parentNode.insertBefore(box, hd.nextSibling); else sh.insertBefore(box, sh.firstChild);
        let ready = null; ready = render(p).catch(() => null); /* drawn now, so the tap can share at once */
        const ef = box.querySelector('.cps-edit');
        if (ef) ef.addEventListener('submit', async e => { e.preventDefault(); const i = ef.querySelector('input'), v = i.value.replace(/\s+/g, ' ').trim(), btn = ef.querySelector('button');
            btn.disabled = true; try { await p.edit(v); p.caption = v; ef.hidden = true; ready = render(p).catch(() => null); toast(t('saved')); } catch (x) { toast(t('editFail')); } btn.disabled = false; });
        box.addEventListener('click', async e => {
            const b = e.target.closest('[data-cps]'); if (!b) return; e.preventDefault(); e.stopPropagation();
            if (b.dataset.cps === 'edit') { const f = box.querySelector('.cps-edit'), i = f.querySelector('input'); f.hidden = !f.hidden; i.value = p.caption || ''; i.placeholder = t('editPh'); if (!f.hidden) setTimeout(() => i.focus(), 30); return; }
            if (b.dataset.cps === 'save') { const on = toggle(p); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.querySelector('span').textContent = t(on ? 'saved' : 'save'); return; }
            const sp = b.querySelector('span'), was = sp.textContent; sp.textContent = t('wait');
            const blob = await ready; sp.textContent = was;
            if (!blob) { toast(t('fail')); ready = render(p).catch(() => null); return; }
            try { await share(blob); } catch (x) { toast(t('fail')); }
        });
    }
    /* 22 Nov 2026: the send button's ✕ (back to Home) is gone again: the universal back is the arrow in the top-left corner (bottom-close.js) */
    /* 20 Dec 2026: the meal page (meal-detail.js LowiMeal) has its own action row (Recipe, Save, Share); attach() is no longer called
       from the chat. It stays for anything older that still calls it. */
    W.LowiChatPost = { attach, saved: shown, keepMeal, keepRecipe, change, load, isSaved, remove, toggle, render };

    /* ---------- LowiMealShare: the share picture (20 Dec 2026, r20 food design SPEC section 6) ----------
       The owner, 20 Dec 2026: "one of our members shared a picture of their food in their WhatsApp story, but they didn't share it in
       our app ... we have to add something so that people would want to screenshot their food picture within our app and then post it
       somewhere else ... the name, the Ampel, the score color, and then the auto-generated name for the food ... and maybe an estimate
       of kilocalories". One 1080 x 1920 story picture drawn on the phone (nothing is uploaded): the same photo blurred and darkened as
       the background, the poster's name and their companion, the photo itself (nothing on it), the food's name, the LOWiSCORE percent (a ring and the number),
       one line of numbers, and the link (lowispike.com/@handle, or lowispike.com) with the LOWiSPIKE wordmark.
       No time, no caption, no birthday, no health data. Handed to the phone's share sheet; where files cannot be shared the picture
       downloads (a computer) or opens big for a long press (older phones). */
    const F = '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
    function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
    /* her companion as a picture (the chat's own SVG drawing), or null */
    function faceImg(uid) {
        try {
            const C = W.LowiCommunity; const h = C && C.face ? C.face(uid, 'shr' + String(uid || '').replace(/[^a-z0-9]/gi, '').slice(-8)) : ''; if (!h) return Promise.resolve(null);
            const box = D.createElement('div'); box.innerHTML = h; const sv = box.querySelector('svg'); if (!sv) return Promise.resolve(null);
            if (!sv.getAttribute('xmlns')) sv.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); sv.setAttribute('width', '200'); sv.setAttribute('height', '250');
            const src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(sv));
            return new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; setTimeout(() => ok(null), 1500); });
        } catch (e) { return Promise.resolve(null); }
    }
    async function draw(post, o) {
        o = o || {}; post = post || {};
        const A = W.LowiAmpel, l = o.l || (A ? A.lang() : lang()), img = await loadImg(post.src), face = await faceImg(post.uid);
        const Wd = 1080, Ht = 1920, c = D.createElement('canvas'); c.width = Wd; c.height = Ht; const g = c.getContext('2d');
        /* the background: the same photo, blurred (drawn tiny, then large) and darkened under a navy veil; never from CSS */
        const sm = D.createElement('canvas'); sm.width = 27; sm.height = 48; const sg = sm.getContext('2d');
        const s0 = Math.max(27 / img.naturalWidth, 48 / img.naturalHeight); sg.drawImage(img, (27 - img.naturalWidth * s0) / 2, (48 - img.naturalHeight * s0) / 2, img.naturalWidth * s0, img.naturalHeight * s0);
        g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(sm, -40, -40, Wd + 80, Ht + 80);
        g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, 0, Wd, Ht);
        let gr = g.createLinearGradient(0, 0, 0, Ht); gr.addColorStop(0, 'rgba(5,11,30,.55)'); gr.addColorStop(.35, 'rgba(5,11,30,.2)'); gr.addColorStop(.62, 'rgba(5,11,30,.75)'); gr.addColorStop(1, 'rgba(5,11,30,.95)');
        g.fillStyle = gr; g.fillRect(0, 0, Wd, Ht);
        const x0 = 90, cw = 900;
        g.textBaseline = 'middle'; g.textAlign = 'left';
        /* who: the name, their companion at the right */
        g.fillStyle = '#fff'; g.font = '750 46px ' + F; g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 12;
        g.fillText(wrap(post.by || '', cw - 120, x => g.measureText(x).width, 1)[0] || '', x0, 292);
        g.shadowBlur = 0;
        if (face) { try { g.drawImage(face, x0 + cw - 64, 252, 64, 80); } catch (e) { } }
        /* the photo, 900 x 900, nothing on it */
        const py = 370, ps = 900, s = Math.max(ps / img.naturalWidth, ps / img.naturalHeight), iw = img.naturalWidth * s, ih = img.naturalHeight * s;
        g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 60; g.shadowOffsetY = 24; rr(g, x0, py, ps, ps, 56); g.fillStyle = '#0b1220'; g.fill(); g.restore();
        g.save(); rr(g, x0, py, ps, ps, 56); g.clip(); g.drawImage(img, x0 + (ps - iw) / 2, py + (ps - ih) / 2, iw, ih); g.restore();
        g.save(); rr(g, x0 + 1, py + 1, ps - 2, ps - 2, 55); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2; g.stroke(); g.restore();
        /* the food's name, at most two lines */
        g.fillStyle = '#fff'; g.font = '780 62px ' + F; const tl = wrap(post.title || '', cw, x => g.measureText(x).width, 2);
        let y = 1340; tl.forEach((t, i) => g.fillText(t, x0, y + i * 70)); y += (tl.length - 1) * 70;
        /* the LOWiSCORE: a ring filled as far as the percent goes, the number, the name beside it (20 Dec 2026, the owner: "Only % wise") */
        const st = A && A.of ? A.of(post.md, post.lvl, post.title) : null;
        if (st === 'snack') { g.fillStyle = '#fff'; g.font = '800 62px ' + F; g.fillText(A.text(st, l), x0, y + 128); y += 160; }   /* 1 Jan 2027: one plain food has no percent */
        else if (st != null) {
            const sy = y + 135, r = 38, cx = x0 + r + 4, col = A.COLORS[A.tone(st)];
            g.save(); g.lineWidth = 15; g.lineCap = 'round';
            g.strokeStyle = A.COLORS.track; g.beginPath(); g.arc(cx, sy, r, 0, Math.PI * 2); g.stroke();
            if (st > 0) { g.strokeStyle = col; g.beginPath(); g.arc(cx, sy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, st / 100)); g.stroke(); }
            g.restore();
            g.fillStyle = '#fff'; g.font = '800 76px ' + F; const nt = A.text(st), nx = cx + r + 34, nw = g.measureText(nt).width; g.fillText(nt, nx, sy + 3);
            g.fillStyle = 'rgba(255,255,255,.72)'; g.font = '750 30px ' + F; try { g.letterSpacing = '4px'; } catch (e) { }
            g.fillText(A.NAME, nx + nw + 30, sy + 6);
            try { g.letterSpacing = '0px'; } catch (e) { }
            y = sy + 40;
        } else y += 60;
        /* the numbers (older posts: none) */
        const nl = numsLine(post.md, l);
        if (nl) { g.fillStyle = 'rgba(255,255,255,.88)'; g.font = '500 36px ' + F; g.fillText(wrap(nl, cw, x => g.measureText(x).width, 1)[0] || '', x0, y + 74); y += 74; }
        /* the link and the wordmark */
        const fy = Math.max(y + 80, 1665);
        g.fillStyle = '#8fe7ff'; g.font = '650 32px ' + F; g.fillText(linkText(o.link), x0, fy);
        g.fillStyle = 'rgba(255,255,255,.82)'; g.font = '800 28px ' + F; g.textAlign = 'right';
        try { g.letterSpacing = '3px'; } catch (e) { }
        g.fillText('LOWiSPIKE', x0 + cw, fy); g.textAlign = 'left';
        return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.92));
    }
    function shareText(post, o) {
        const A = W.LowiAmpel, st = A && A.of ? A.of(post.md, post.lvl, post.title) : null;
        return [post.title || '', st === 'snack' ? A.text(st, o && o.l) : st != null ? A.NAME + ' ' + A.text(st) : '', linkText(o && o.link)].filter(Boolean).join(' \u00b7 ');
    }
    function bigView(blob, l) {
        const u = URL.createObjectURL(blob), v = D.createElement('div'); v.className = 'cps-view'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
        v.innerHTML = '<img alt="" src="' + u + '"><p>' + ml('open', l) + '</p><button type="button" class="cps-x" aria-label="Close">\u00d7</button>';
        const shut = () => { v.remove(); setTimeout(() => URL.revokeObjectURL(u), 1000); };
        v.querySelector('.cps-x').addEventListener('click', shut); D.body.appendChild(v);
    }
    /* -> 'shared' | 'cancelled' | 'downloaded' | 'shown' | 'failed' */
    async function shareMeal(post, o) {
        o = o || {}; const l = o.l || lang();
        let blob = o.blob || null; if (!blob) { try { blob = await draw(post, o); } catch (e) { blob = null; } }
        const N = W.navigator, text = shareText(post, o);
        if (!blob) {
            try { if (N.share) { await N.share({ text, url: 'https://' + linkText(o.link) }); return 'shared'; } } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
            return 'failed';
        }
        const f = new File([blob], shareName(post.title, Date.now()), { type: 'image/jpeg' });
        if (N.canShare && N.share && N.canShare({ files: [f] })) { try { await N.share({ files: [f], text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; } }
        const touch = (W.matchMedia && W.matchMedia('(pointer: coarse)').matches) || 'ontouchstart' in W;
        if (touch) { bigView(blob, l); return 'shown'; }
        const u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = f.name; D.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
        return 'downloaded';
    }
    W.LowiMealShare = { draw, share: shareMeal, text: shareText, fileName: shareName, numsLine };
})(typeof window !== 'undefined' ? window : null);

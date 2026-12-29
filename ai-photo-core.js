/* ai-photo-core.js (29 Dec 2026): was this picture made by AI? It is read from what the file itself says.
   Emmanuel: "some people have been cheating and they've been using AI pictures in the ... community chat. We can look at metadata, right?
   So we should be able to determine if a picture was taken or ... is basically AI. And if it's AI, it should say AI when they upload it."

   read(file) looks at the ORIGINAL file, before the app draws it again (that drops everything a file says about itself), and answers
     'ai'    the file says a generator made it: the source type "trainedAlgorithmicMedia" (picture generators write it into their signed
             content credentials or into the photo's own XMP / IPTC fields), a generator's own fields (its prompt and settings), the
             AI label Chinese generators must write, a generator's name in the software or credit field, or its standard file name
     'edit'  a real photo that was changed with AI ("compositeWithTrainedAlgorithmicMedia", the AI eraser of a phone's photo app)
     ''      nothing says so. That is not a promise: a screenshot, a messenger or an editor removes these fields. So the app only ever
             says "AI picture" with proof and never accuses anyone on a guess. Content credentials alone are no proof: real cameras
             write them too.
   The answer travels in the picture's file name (chat-ai-<id>.jpg, meal-aied-<id>.jpg, an album chat-ais_oae-<id>-1.jpg with one letter
   for each picture: o nothing, a AI, e edited), so everybody sees the same label and the server needs no new field. of(address) reads it
   back. A For You post keeps the letters in meta.ai.
   keep(x, mark) / kept(x): the app draws a picked photo smaller at once; the new blob or data address keeps the answer of its original.
   Nothing here sends anything. Pure except keep(). Tested in tests/ai-photo-20261229.test.cjs. */
(function (root, factory) {
    const api = factory();
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root) root.LowiAiPhoto = api;
})(typeof window !== 'undefined' ? window : null, function () {
    'use strict';
    const HEAD = 4e6, TAIL = 1.5e6;
    const W = {
        ai: ['AI picture', 'KI-Bild', 'Imagen de IA'],
        edit: ['Edited with AI', 'Mit KI bearbeitet', 'Editada con IA'],
        mix: ['With AI pictures', 'Mit KI-Bildern', 'Con imágenes de IA'],
        short: ['AI', 'KI', 'IA'],
        line: ['This is an AI picture.', 'Das ist ein KI-Bild.', 'Esta es una imagen de IA.'],
        real: ['A photo of your real food gives up to {n} XP.', 'Ein Foto von deinem echten Essen gibt bis {n} XP.', 'Una foto de tu comida real da hasta {n} XP.'],
        shoot: ['Take a photo of your real food.', 'Mach ein Foto von deinem echten Essen.', 'Haz una foto de tu comida real.'],
        noXp: ['No XP', 'Keine XP', 'Sin XP'],
        editNoXp: ['Edited with AI, no XP', 'Mit KI bearbeitet, keine XP', 'Editada con IA, sin XP']
    };
    const li = l => Math.max(0, ['en', 'de', 'es'].indexOf(String(l || 'en').slice(0, 2).toLowerCase()));
    const word = (k, l, v) => { let s = (W[k] || [''])[li(l)]; if (v) for (const x in v) s = s.split('{' + x + '}').join(String(v[x])); return s; };

    /* ---------- the file ---------- */
    /* what a generator calls itself in the software, maker, creator-tool or description field */
    const MAKER = /\b(?:midjourney|dall[\s\u00b7.-]?e\b|chatgpt|openai|stable ?diffusion|stability ai|novelai|comfyui|invokeai|automatic1111|fooocus|black forest labs|flux\.\d|ideogram|leonardo\.ai|adobe firefly|imagen ?\d|nano ?banana|grok image|meta ai|ai[ -]generated|generated (?:by|with) ai)\b/i;
    const NAME = /^(?:chatgpt image\b|dall[\u00b7.\- ]?e[ _-]|gemini_generated_image|grok[-_ ]image|midjourney[_ -])/i;
    const text = b => { try { return new TextDecoder('latin1').decode(b); } catch (e) { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return s; } };
    /* the text parts of a PNG: [keyword, value] */
    function pngText(b, s) {
        const out = []; if (s.slice(1, 4) !== 'PNG') return out;
        for (let i = 8; i + 12 <= b.length;) {
            const n = ((b[i] << 24) | (b[i + 1] << 16) | (b[i + 2] << 8) | b[i + 3]) >>> 0, k = s.slice(i + 4, i + 8);
            if (k === 'tEXt' || k === 'iTXt') { const v = s.slice(i + 8, i + 8 + Math.min(n, 60000)), z = v.indexOf('\0'); if (z > 0) out.push([v.slice(0, z), v.slice(z + 1).replace(/^\0\0[^\0]*\0[^\0]*\0/, '')]); }
            if (k === 'IEND' || n > b.length) break;
            i += 12 + n;
        }
        return out;
    }
    /* the few EXIF fields that name a camera or a program: { desc, make, model, soft, artist, note } */
    function exif(b, s) {
        const o = {}; let t = s.indexOf('Exif\0\0'); if (t >= 0) t += 6; else { t = s.indexOf('eXIf'); if (t >= 0) t += 4; else if (s.slice(8, 12) === 'WEBP' && (t = s.indexOf('EXIF')) >= 0) t += 8; }
        if (t < 0 || t + 8 > b.length) return o;
        const le = s.slice(t, t + 2) === 'II'; if (!le && s.slice(t, t + 2) !== 'MM') return o;
        const u16 = i => (le ? b[i] | (b[i + 1] << 8) : (b[i] << 8) | b[i + 1]) || 0, u32 = i => (le ? u16(i) + u16(i + 2) * 65536 : u16(i) * 65536 + u16(i + 2));
        const KEY = { 0x010e: 'desc', 0x010f: 'make', 0x0110: 'model', 0x0131: 'soft', 0x013b: 'artist', 0x9286: 'note' };
        const ifd = (at, deep) => {
            if (at <= t || at + 2 > b.length) return; const n = Math.min(u16(at), 200);
            for (let k = 0; k < n; k++) {
                const e = at + 2 + k * 12; if (e + 12 > b.length) return; const tag = u16(e), type = u16(e + 2), len = u32(e + 4);
                if (tag === 0x8769 && !deep) { ifd(t + u32(e + 8), true); continue; }
                const f = KEY[tag]; if (!f || (type !== 2 && type !== 7) || !len) continue;
                const p = len <= 4 ? e + 8 : t + u32(e + 8); o[f] = s.slice(p, p + Math.min(len, 20000)).replace(/\0/g, '').trim();
            }
        };
        ifd(t + u32(t + 4), false); return o;
    }
    const settings = v => /\bSteps: ?\d+/.test(v) && /\b(?:Sampler|CFG scale|Seed): ?/.test(v);
    /* bytes = the file (its beginning and end are enough), name = its file name */
    function scan(bytes, name) {
        const b = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes || 0), s = text(b), x = exif(b, s);
        const made = s.indexOf('trainedAlgorithmicMedia') >= 0, mixed = s.indexOf('compositeWithTrainedAlgorithmicMedia') >= 0 || s.indexOf('digitalsourcetype/compositeSynthetic') >= 0;
        const camera = !!(x.make && x.model && !MAKER.test(x.make + ' ' + x.model)) || /digitalsourcetype\/(?:digitalCapture|computationalCapture)/.test(s);
        /* both are named: a real camera photo with something made by AI in it was edited; without a camera the picture began as AI */
        if (made) return mixed && camera ? 'edit' : 'ai';
        const png = pngText(b, s);
        for (const [k, v] of png) {
            if (k === 'parameters' && settings(v)) return 'ai';
            if ((k === 'prompt' || k === 'workflow') && /"class_type"|"last_node_id"/.test(v)) return 'ai';
            if (/^(?:invokeai_metadata|invokeai_graph|sd-metadata|dream)$/i.test(k)) return 'ai';
            if (/^(?:software|source|author|description|title)$/i.test(k) && (MAKER.test(v.slice(0, 400)) || /\bJob ID: [0-9a-f-]{30,}/i.test(v))) return 'ai';
        }
        if (settings(x.note || '') || settings(x.desc || '') || /\bJob ID: [0-9a-f-]{30,}/i.test(x.desc || '')) return 'ai';
        if (MAKER.test([x.soft, x.make, x.artist, (x.desc || '').slice(0, 200)].join(' | '))) return 'ai';
        const tool = /CreatorTool(?:>|=")([^<"]{1,120})/.exec(s); if (tool && MAKER.test(tool[1])) return 'ai';
        if (/Made with Google AI/i.test(s) || /AIGC[^]{0,80}?Label(?:&quot;|"|\\")\s*:\s*(?:&quot;|"|\\")1/.test(s)) return 'ai';
        if (mixed || /(?:Edited|Modified) with (?:Google AI|Galaxy AI|Clean ?Up)|Apple Photos Clean ?Up/i.test(s)) return 'edit';
        return NAME.test(String(name || '')) ? 'ai' : '';
    }
    const buf = f => (f.arrayBuffer ? f.arrayBuffer() : new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsArrayBuffer(f); }));
    /* never throws and never holds a photo up: no answer in time = nothing known */
    async function read(file, ms) {
        if (!file || !file.slice) return '';
        const go = (async () => {
            const n = +file.size || 0, a = new Uint8Array(await buf(n > HEAD + TAIL ? file.slice(0, HEAD) : file)); let m = scan(a, file.name);
            if (!m && n > HEAD + TAIL) m = scan(new Uint8Array(await buf(file.slice(n - TAIL))), '');
            return m;
        })().catch(() => '');
        let t; const late = new Promise(ok => { t = setTimeout(() => ok(''), ms || 2500); });
        const m = await Promise.race([go, late]); clearTimeout(t); return m;
    }

    /* ---------- the answer stays with the picture ---------- */
    const objs = typeof WeakMap === 'function' ? new WeakMap() : null, strs = new Map();
    const key = u => { u = String(u); return u.length + ':' + u.slice(0, 40) + u.slice(Math.floor(u.length / 2), Math.floor(u.length / 2) + 40) + u.slice(-60); };
    function keep(x, m) { if (!x || !m) return x; if (typeof x === 'object') { if (objs) objs.set(x, m); } else { strs.set(key(x), m); if (strs.size > 60) strs.delete(strs.keys().next().value); } return x; }
    const kept = x => (!x ? '' : typeof x === 'object' ? (objs && objs.get(x)) || '' : strs.get(key(x)) || '');
    const L = { ai: 'a', edit: 'e' }, U = { a: 'ai', e: 'edit' };
    const letters = marks => { const s = (marks || []).map(m => L[m] || 'o').join('').slice(0, 8); return /[ae]/.test(s) ? s : ''; };
    const unletter = s => (/^[oae]{1,8}$/.test(String(s || '')) ? String(s).split('').map(c => U[c] || '') : []);
    /* what goes between "chat-" or "meal-" and the picture's own id */
    function prefix(marks) { const a = Array.isArray(marks) ? marks : [marks]; if (a.length < 2) return a[0] === 'ai' ? 'ai-' : a[0] === 'edit' ? 'aied-' : ''; const s = letters(a); return s ? 'ais_' + s + '-' : ''; }
    function of(src) {
        const s = String(src || ''), m = /\/(?:chat|meal)-(ai|aied)-p[A-Za-z0-9]/.exec(s); if (m) return m[1] === 'ai' ? 'ai' : 'edit';
        const a = /\/chat-ais_([oae]{2,8})-p[A-Za-z0-9_-]*-([1-8])\.jpg/.exec(s); return a ? U[a[1][+a[2] - 1]] || '' : '';
    }
    /* one word for a post with several pictures (meta.ai) */
    function sum(s) { const a = unletter(s), n = a.filter(m => m === 'ai').length; return !a.length ? '' : n && n === a.length ? 'ai' : n ? 'mix' : a.indexOf('edit') >= 0 ? 'edit' : ''; }
    const pill = (m, l, cls) => (m && W[m] ? '<span class="lw-aip' + (cls ? ' ' + cls : '') + '" data-noi18n>' + (cls === 'lw-aip-s' ? word('short', l) : word(m, l)) + '</span>' : '');
    return { read, scan, keep, kept, letters, unletter, prefix, of, sum, pill, word, W };
});

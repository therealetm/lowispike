/* cook-game.js: the cooking game in the Kitchen (9 Dec 2026).
   Emmanuel, 9 Dec 2026: "Kitchen is great. The only thing that's really bad about Kitchen is the cooking game ... how it's played doesn't
   make sense. It doesn't look like you're actually cooking. What I wanted was to be able to use the cooking game as content ... channels
   that post animated cooking videos ... they made a game and use that game as content ... every interface has viral potential."

   So a recipe is cooked on a real counter, drawn on one canvas (no library): a cutting board with a knife, a pan or a pot on the hob,
   a bowl or a glass, an oven or an air fryer when the recipe needs one, and a plate. Every step is one real action with one clear hint:
     slice   swipe across the food: the knife follows the finger, the food falls apart in slices, juice flies, the pieces slide into the pan
     heat    turn the knob: the ring glows, the oil shimmers
     pour    hold: the bottle (your own product's picture) tips, a stream runs, the pool spreads
     spoon   tap: a dollop plops in with a squash
     sprinkle hold: the grains rain down
     crack   tap the egg twice: it cracks, opens, the egg drops in and spreads (sizzles in a hot pan)
     drop    drag the food in (a tap throws it in): it bounces and settles
     stir    stir in circles: everything turns with the spoon and browns, steam rises, oil bubbles pop
     flip    flick up: it flies, turns and lands golden side up
     bake    swipe up: the tray slides into the oven, the timer runs, the food browns behind the glass, ding, tap to take it out
     plate   swipe down: the food lands on the plate, herbs fall, steam, light rays: the beauty shot
   A big button under the picture does the same as the gesture (for anyone who does not swipe), Enter or Space too, and a finger shows the
   gesture when nothing happens for a moment. Small sounds (Web Audio) follow the app's own sound switch; prefers-reduced-motion turns off
   camera moves, shakes and most particles.
   At the end the game plays the whole cooking again by itself on an upright 720x1280 canvas with the dish name and records it with the
   browser's own recorder (the jelly-film.js approach: nothing is uploaded or kept), so the finished dish comes with a short clip to share.
   The recipes, the kitchen's food, "I ate this", the shopping list and the spending stay in fridge-kitchen.js; this file only plays.
   No XP here. Pure parts (plan, method, words) are exported for node tests. */
(function (root) {
    'use strict';
    /* ---------- words (EN, DE, ES) ---------- */
    const TX = {
        en: {
            heat: 'Turn the knob', heatS: 'Heat the pan', boilS: 'Heat the water', pour: 'Hold to pour', spoon: 'Tap to spoon it in', sprinkle: 'Hold to sprinkle',
            slice: 'Swipe across to slice', crack: 'Tap the egg to crack it', drop: 'Drag it in', stir: 'Stir in circles', mix: 'Mix in circles', flip: 'Flick up to flip',
            bake: 'Swipe up: into the oven', bakeF: 'Swipe up: into the air fryer', wait: 'Wait for the ding', out: 'Tap to take it out', plate: 'Swipe down to serve', ready: 'Ready!',
            bHeat: 'Turn on', bPour: 'Hold to pour', bSpoon: 'Spoon', bSprinkle: 'Hold to sprinkle', bSlice: 'Slice', bCrack: 'Crack', bDrop: 'Add', bStir: 'Stir', bMix: 'Mix', bFlip: 'Flip', bBake: 'In it goes', bOut: 'Take it out', bPlate: 'Serve',
            rest: 'and the rest', perfect: 'Perfect!', film: 'Making your video…', filmGo: 'Make my video', share: 'Share video', save: 'Save', saved: 'Saved.', ate: 'I ate this', again: 'Cook something else',
            miss: 'Put what’s missing on my list', vidSub: 'Your cooking video. It stays on your phone until you share it.', fail: 'That did not work. Try again.', step: 'Step {a} of {b}', game: 'Cooking game'
        },
        de: {
            heat: 'Dreh den Knopf', heatS: 'Pfanne heiß machen', boilS: 'Wasser heiß machen', pour: 'Halten zum Eingießen', spoon: 'Tippen zum Löffeln', sprinkle: 'Halten zum Streuen',
            slice: 'Wisch drüber zum Schneiden', crack: 'Tipp aufs Ei zum Aufschlagen', drop: 'Zieh es hinein', stir: 'Rühr im Kreis', mix: 'Misch im Kreis', flip: 'Schnipp nach oben zum Wenden',
            bake: 'Nach oben wischen: in den Ofen', bakeF: 'Nach oben wischen: in die Heißluftfritteuse', wait: 'Warte auf das Ding', out: 'Tippen zum Rausnehmen', plate: 'Nach unten wischen zum Anrichten', ready: 'Fertig!',
            bHeat: 'Anmachen', bPour: 'Halten: gießen', bSpoon: 'Löffeln', bSprinkle: 'Halten: streuen', bSlice: 'Schneiden', bCrack: 'Aufschlagen', bDrop: 'Hinein', bStir: 'Rühren', bMix: 'Mischen', bFlip: 'Wenden', bBake: 'Hinein damit', bOut: 'Rausnehmen', bPlate: 'Anrichten',
            rest: 'und der Rest', perfect: 'Perfekt!', film: 'Dein Video wird gemacht…', filmGo: 'Mein Video machen', share: 'Video teilen', save: 'Speichern', saved: 'Gespeichert.', ate: 'Hab ich gegessen', again: 'Etwas anderes kochen',
            miss: 'Was fehlt auf meine Liste', vidSub: 'Dein Kochvideo. Es bleibt auf deinem Handy, bis du es teilst.', fail: 'Das hat nicht geklappt. Versuch es nochmal.', step: 'Schritt {a} von {b}', game: 'Kochspiel'
        },
        es: {
            heat: 'Gira el mando', heatS: 'Calienta la sartén', boilS: 'Calienta el agua', pour: 'Mantén para verter', spoon: 'Toca para echar una cucharada', sprinkle: 'Mantén para espolvorear',
            slice: 'Desliza encima para cortar', crack: 'Toca el huevo para cascarlo', drop: 'Arrástralo dentro', stir: 'Remueve dando vueltas', mix: 'Mezcla dando vueltas', flip: 'Desliza hacia arriba para dar la vuelta',
            bake: 'Desliza hacia arriba: al horno', bakeF: 'Desliza hacia arriba: a la freidora', wait: 'Espera al ding', out: 'Toca para sacarlo', plate: 'Desliza hacia abajo para servir', ready: '¡Listo!',
            bHeat: 'Encender', bPour: 'Mantén: verter', bSpoon: 'Cucharada', bSprinkle: 'Mantén: espolvorear', bSlice: 'Cortar', bCrack: 'Cascar', bDrop: 'Echar', bStir: 'Remover', bMix: 'Mezclar', bFlip: 'Dar la vuelta', bBake: 'Adentro', bOut: 'Sacar', bPlate: 'Servir',
            rest: 'y el resto', perfect: '¡Perfecto!', film: 'Haciendo tu vídeo…', filmGo: 'Hacer mi vídeo', share: 'Compartir vídeo', save: 'Guardar', saved: 'Guardado.', ate: 'Me lo comí', again: 'Cocinar otra cosa',
            miss: 'Lo que falta a mi lista', vidSub: 'Tu vídeo de cocina. Se queda en tu móvil hasta que lo compartas.', fail: 'No ha funcionado. Inténtalo otra vez.', step: 'Paso {a} de {b}', game: 'Juego de cocina'
        }
    };
    const word = (lg, k, v) => { let s = (TX[lg] || TX.en)[k] || TX.en[k] || k; for (const x in v || {}) s = s.split('{' + x + '}').join(v[x]); return s; };

    /* ---------- how a recipe is cooked ----------
       The dish name decides first, then the steps. 9 Dec 2026: the old rule called a frozen yogurt, a pudding and a sparkling water "Pan"
       because their steps say "stir"; cold dishes are a bowl, drinks a glass. */
    const RX = {
        fryer: /air-?fr|airfryer|heißluft|freidora de aire/,
        glass: /\b(water|wasser|tea|tee|fizz|coffee|kaffee|matcha|lemonade|limonade|float|schorle|latte|drink|soda|spritz)\b/,
        cold: /frozen|freez|gefror|pops|bark|pudding|mousse|cups|jars|parfait|overnight|smoothie|salad|salat|tabbouleh|board|dip\b|bites|yogurt with|joghurt mit|cottage cheese with|skyr|chia|bowl with|cucumber (boats|rounds)|rounds with|cheesecake/,
        pan: /fried|\bfry\b|pan\b|pfanne|omelet|scrambl|rührei|pancake|pfannkuchen|schmarrn|okonomiyaki|frittata|\bwok\b|smash|burger|halloumi|cutlet|schnitzel|frikadell|risotto|carbonara|seared|grilled/,
        pot: /soup|suppe|broth|brühe|ramen|jammy|boiled|gekocht|chili|ragout|ragù|bolognese|curry|stew|eintopf/,
        oven: /bake|baked|roast|sheet-pan|\btray\b|blech|lasagne|muffin|gratin|crisps|\bchips\b|fries|nuggets|pizza|ofen|horno|steak|crunch/,
        sPan: /\b(fry|fried|sear|saut|brown|toast|grill|skillet|pan|pfanne|braten|anbraten|sartén)/,
        sPot: /\b(boil|simmer|poach|kochen|köcheln|hervir)/,
        sOven: /\b(bake|oven|roast|backofen|ofen|horno)/
    };
    function method(name, text) {
        const n = String(name || '').toLowerCase(), s = String(text || '').toLowerCase();
        if (RX.fryer.test(n + ' ' + s)) return 'fryer';
        if (RX.glass.test(n) && !RX.pan.test(n)) return 'glass';
        if (/sheet-pan|blech|traybake|tray bake/.test(n)) return 'oven';
        if (RX.pan.test(n)) return 'pan';
        if (RX.cold.test(n)) return 'bowl';
        if (RX.pot.test(n)) return 'pot';
        if (RX.oven.test(n)) return 'oven';
        if (RX.sOven.test(s)) return 'oven';
        if (RX.sPan.test(s)) return 'pan';
        if (RX.sPot.test(s)) return 'pot';
        return 'bowl';
    }
    /* what a food looks like in pieces: [colour, flesh/juice colour] */
    const COL = {
        tomato: ['#e5533d', '#f4846a'], strawberry: ['#e23b4e', '#f27b86'], berries: ['#4b3f9e', '#7b5bc4'], cucumber: ['#4f9a3f', '#d9f0b0'], pepper: ['#e5533d', '#f7a08d'],
        zucchini: ['#3f7f35', '#e6f0c0'], broccoli: ['#4f9a3f', '#8bc66a'], cauliflower: ['#efe6cf', '#fff8e6'], avocado: ['#5b7f2a', '#c5df7a'], onion: ['#b07cc0', '#f3e5f5'],
        garlic: ['#efe6d2', '#fffaf0'], carrot: ['#f08a24', '#ffb366'], mushroom: ['#a68c70', '#efe2cf'], lettuce: ['#7cc05a', '#c9ec9e'], spinach: ['#3f8f4a', '#76c06a'],
        lemon: ['#f5d33b', '#fff1a6'], apple: ['#d94a3a', '#fff3cf'], banana: ['#f5d76e', '#fff6d0'], potato: ['#c99a5a', '#f6e3a6'], sweetpotato: ['#b5562a', '#f39a4c'],
        mince: ['#c9404c', '#d9606a'], chicken: ['#f1c6b6', '#f7ddd2'], turkey: ['#f0c4b0', '#f7dccd'], beef: ['#b03a3a', '#d06060'], pork: ['#efb3a8', '#f7d0c8'],
        fish: ['#efe6da', '#fbf6ee'], salmon: ['#f08a5d', '#ffb08a'], shrimp: ['#f4a27a', '#ffd0b5'], tofu: ['#f3efe2', '#fffdf6'], cheese: ['#f5c542', '#ffe08a'],
        bacon: ['#d0605a', '#f4c0a8'], sausage: ['#b85b3a', '#e08a6a'], olives: ['#56602a', '#8b9a4a'], almonds: ['#a8743f', '#e8d2a8'], nuts: ['#b5814a', '#ecd3a5'],
        beans: ['#8a3b2a', '#c26a50'], lentils: ['#a0602a', '#d0904a'], rice: ['#f6f2e6', '#ffffff'], pasta: ['#f2d68a', '#fbe8b0'], oats: ['#d9c28a', '#efe0b8'],
        eggs: ['#fff6e0', '#ffc533'], bread: ['#c8904a', '#f2d9a8'], pickles: ['#7a9a3a', '#c8d890'], seeds: ['#d8c690', '#efe2b8'], chocolate: ['#5a3420', '#7a4a2a']
    };
    const LIQ = {
        oil: ['#f3cf5a', .32], butter: ['#f5d98a', .75], milk: ['#f7f5ee', .95], cream: ['#fbf6e8', .95], yogurt: ['#f6f3ec', 1], quark: ['#f4efe4', 1], cottage: ['#f2ede2', 1],
        creamcheese: ['#f7f2e6', 1], honey: ['#d99a2b', .85], juice: ['#f5a623', .85], water: ['#bfe3f7', .35], coffee: ['#5a3a22', .92], tea: ['#b5793a', .7], cola: ['#3b1d12', .9]
    };
    /* the colour of a liquid or a soft food, by its kind and then its name (passata is red, vinegar pale) */
    function liqOf(k, name) {
        const n = String(name || '').toLowerCase();
        if (/passata|tomat|ketchup|sauce|soße|salsa|paste|mark/.test(n)) return ['#c8321f', .95];
        if (/vinegar|essig|vinagre/.test(n)) return ['#e8d9a8', .4];
        if (/soy|soja/.test(n)) return ['#3a2414', .85];
        if (/pesto/.test(n)) return ['#5a8a2a', .95];
        if (/mustard|senf|mostaza/.test(n)) return ['#d9a520', .95];
        if (/broth|brühe|caldo|stock/.test(n)) return ['#d6a14a', .6];
        return LIQ[k] || ['#f4efe4', .95];
    }
    const SPOONY = /^(quark|cottage|creamcheese|yogurt|butter|cream)$/;
    /* the colour of a spice by its name */
    function spiceCol(name) {
        const n = String(name || '').toLowerCase();
        return /paprika|chili|curry|cayenne|pimentón/.test(n) ? '#c0452c' : /cinnamon|zimt|canela|cumin|kreuzkümmel|comino|cocoa|kakao|cacao|nibs|coffee|espresso|vanill/.test(n) ? '#7a4a28'
            : /oregano|basil|basilikum|herb|kräut|dill|parsley|petersil|perejil|mint|minze|chive|schnittlauch/.test(n) ? '#4f8f3a' : /pepper|pfeffer|pimienta/.test(n) ? '#3a3330'
            : /chia|seed|samen|sesam|semilla/.test(n) ? '#4a4038' : /cheese|käse|parmesan|queso/.test(n) ? '#f2d06a' : '#f4efe6';
    }
    /* what kind of "add" a food is: pour (liquid), spoon (soft) or sprinkle (spice, seeds, grated) */
    function addKind(k, name) {
        const n = String(name || '').toLowerCase();
        if (/gerieben|grated|rallad|ground|gemahlen|molid|parmesan|seeds|samen|chia|nibs|zimt|cinnamon|canela|pulver|powder|polvo|oregano|paprika|pepper|pfeffer|salz|salt|herb|kräut|cumin|vanill|cocoa|kakao/.test(n) || k === 'salt' || k === 'seeds') return 'sprinkle';
        if (SPOONY.test(k || '')) return 'spoon';
        if (LIQ[k] || /milch|milk|öl|oil|saft|juice|wasser|water|brühe|broth|sauce|soße|passata|essig|vinegar|sirup|syrup|leche|aceite/.test(n)) return 'pour';
        return 'spoon';
    }
    /* the eggs become... */
    function eggForm(title, m) {
        const n = String(title || '').toLowerCase();
        return /omelet|frittata|okonomiyaki|tortilla/.test(n) ? 'omelette' : /scrambl|rührei|revuelto|fried rice|wok|schmarrn/.test(n) ? 'scramble' : /pancake|pfannkuchen|tortita/.test(n) ? 'pancakes'
            : /jammy|boiled|gekocht|ramen/.test(n) || m === 'pot' ? 'boiled' : 'fried';
    }
    const MAXPREP = 6;
    /* the steps of one recipe. spec.ings: [{k, name, label, act: chop|crack|whole|add, have}] */
    function plan(spec) {
        spec = spec || {}; const m = spec.method || method(spec.title, ''), ings = (spec.ings || []).map((g, i) => Object.assign({ i }, g));
        const vessel = m === 'oven' || m === 'fryer' ? 'tray' : m;
        const used = {}, prep = [], take = (g) => { used[g.i] = 1; return g.i; };
        const ICE = /^(ice|eis|eiswürfel|hielo)\b/i, SOLID = /^(mince|beef|chicken|turkey|pork|fish|salmon|shrimp|tofu|sausage|bacon)$/;
        const kindOf = g => ICE.test(g.name || '') ? 'ice' : g.k === 'eggs' ? 'crack' : g.act === 'chop' && g.k !== 'mince' ? 'slice' : g.act === 'add' && !SOLID.test(g.k || '') ? addKind(g.k, g.name) : 'drop';
        const by = t => ings.filter(g => !used[g.i] && kindOf(g) === t);
        const isFat = g => /^(oil|butter)$/.test(g.k || '');
        if (m === 'pan' || m === 'pot') prep.push({ t: 'heat' });
        if (m === 'pan') { const fat = ings.find(g => isFat(g) && kindOf(g) !== 'sprinkle'); if (fat) prep.push({ t: 'pour', i: [take(fat)] }); }
        const base = vessel === 'bowl' || vessel === 'glass';
        const order = base ? ['pour', 'spoon', 'slice', 'drop', 'crack', 'sprinkle'] : ['slice', 'drop', 'crack', 'spoon', 'pour', 'sprinkle'];
        for (const t of order) {
            const list = by(t); if (!list.length) continue;
            if (t === 'slice') list.slice(0, 2).forEach(g => prep.push({ t, i: [take(g)] }));
            else if (t === 'crack') prep.push({ t, i: [take(list[0])].concat(list.slice(1).map(take)) });
            else if (t === 'sprinkle' || t === 'drop') prep.push({ t, i: list.slice(0, t === 'drop' ? 2 : 4).map(take) });
            else prep.push({ t, i: [take(list[0])] });
        }
        /* never more than six prep steps: the rest goes in with the cooking */
        const cut = ['sprinkle', 'pour', 'spoon', 'slice', 'drop', 'crack'];
        while (prep.filter(s => s.i).length > MAXPREP) { let last = null; for (const t of cut) { last = prep.slice().reverse().find(s => s.t === t && !(s.t === 'pour' && isFat(ings[s.i[0]]) && m === 'pan')); if (last) break; } if (!last) break; last.i.forEach(i => { delete used[i]; }); prep.splice(prep.indexOf(last), 1); }
        const rest = ings.filter(g => !used[g.i]).map(g => g.i);
        const steps = prep.slice();
        const form = ings.some(g => g.k === 'eggs') ? eggForm(spec.title, m) : '';
        if (m === 'pan') {
            steps.push({ t: 'stir', rest });
            if (/pancake|omelet|frittata|okonomiyaki|burger|smash|patty|cutlet|schnitzel|frikadell|halloumi|fish|salmon|lachs|fisch|steak|toast/.test(String(spec.title || '').toLowerCase()) || form === 'pancakes' || form === 'omelette') steps.push({ t: 'flip' });
        } else if (m === 'pot') steps.push({ t: 'stir', rest });
        else if (vessel === 'tray') steps.push({ t: 'bake', rest });
        else steps.push({ t: 'mix', rest });
        steps.push({ t: 'plate' });
        return { method: m, vessel, form, steps };
    }
    const core = { TX, word, method, plan, addKind, spiceCol, eggForm, COL, LIQ, MAXPREP };
    if (typeof module === 'object' && module.exports) { module.exports = core; return; }
    const W = root, D = W && W.document;
    if (!W || !D || W.LowiCookGame) return;

    /* ---------- helpers ---------- */
    const lang = () => { let l = 'en'; try { l = (W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || localStorage.getItem('lowispike.lang') || D.documentElement.lang || 'en'; } catch (e) { } l = String(l).slice(0, 2); return TX[l] ? l : 'en'; };
    const w = (k, v) => word(lang(), k, v);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const reduced = () => { try { return W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
    const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) { } };
    const R = (a, b) => a + Math.random() * (b - a);
    const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
    const TAU = Math.PI * 2;
    const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
    function rr(g, x, y, ww, h, r) { r = Math.min(r, ww / 2, h / 2); g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + h, r); g.arcTo(x + ww, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); }
    function hexA(hex, a) { const h = String(hex).replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16); return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')'; }
    function mixHex(a, b, t) { const p = x => { const n = parseInt(String(x).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }, A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }

    /* ---------- sounds: small, made in the browser, the app's own switch and volume ---------- */
    const SND = (() => {
        let ac = null, out = null, noiseBuf = null;
        const on = () => { try { if (W.LowiSFX && W.LowiSFX.on) return W.LowiSFX.on() && W.LowiSFX.vol() > 0; const j = JSON.parse(localStorage.getItem('lowi_sfx') || 'null'); return !j || j.on !== false; } catch (e) { return true; } };
        const vol = () => { try { return W.LowiSFX && W.LowiSFX.vol ? W.LowiSFX.vol() : 0.7; } catch (e) { return 0.7; } };
        function ctx() {
            try {
                if (!ac) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (e) { } const AC = W.AudioContext || W.webkitAudioContext; if (!AC) return null; ac = new AC(); out = ac.createGain(); out.connect(ac.destination); }
                if (ac.state === 'suspended' && ac.resume) ac.resume().catch(() => { });
                return ac;
            } catch (e) { return null; }
        }
        function noise() { if (noiseBuf) return noiseBuf; const n = ac.sampleRate * 1.5, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; return (noiseBuf = b); }
        /* one kit per output: the speakers, or the film's sound track only */
        function kit(dest, audible) {
            const live = () => !!ctx() && (audible ? on() : true);
            const bus = () => { if (!dest.g) { dest.g = ac.createGain(); dest.g.connect(dest.node || out); } dest.g.gain.value = audible ? 0.9 * vol() : 0.8; return dest.g; };
            function tone(f, t0, dur, type, gn, f2) { const o = ac.createOscillator(), e = ac.createGain(), t = ac.currentTime + (t0 || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(gn || .2, t + .008); e.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(e); e.connect(bus()); o.start(t); o.stop(t + dur + .05); }
            function burst(t0, dur, freq, q, gn, type) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(), t = ac.currentTime + (t0 || 0); s.buffer = noise(); f.type = type || 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1; e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(gn || .3, t + .005); e.gain.exponentialRampToValueAtTime(.0001, t + dur); s.connect(f); f.connect(e); e.connect(bus()); s.start(t, Math.random()); s.stop(t + dur + .05); }
            const K = {
                chop() { burst(0, .05, 3400, 1.4, .4); tone(150, .005, .09, 'sine', .4, 70); },
                swish() { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(), t = ac.currentTime; s.buffer = noise(); f.type = 'bandpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(6000, t + .14); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.16, t + .03); e.gain.exponentialRampToValueAtTime(.0001, t + .16); s.connect(f); f.connect(e); e.connect(bus()); s.start(t, Math.random()); s.stop(t + .2); },
                crack() { burst(0, .03, 2600, 4, .45); burst(.035, .05, 1500, 3, .3); tone(95, .02, .06, 'sine', .2); },
                plop() { tone(240, 0, .12, 'sine', .25, 90); burst(0, .04, 900, 1, .06); },
                splat() { tone(160, 0, .1, 'sine', .25, 70); burst(0, .09, 700, .8, .12, 'lowpass'); },
                hiss(n) { burst(0, .55, 5200, .6, .2 * (n || 1), 'highpass'); for (let i = 0; i < 7; i++) burst(.02 + i * .05, .02, R(5000, 8000), 7, .14); },
                click() { tone(1300, 0, .03, 'square', .05); tone(650, .03, .03, 'square', .04); },
                fwoomp() { burst(0, .5, 380, .7, .22, 'lowpass'); tone(70, 0, .4, 'sine', .12, 110); },
                whoosh() { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(), t = ac.currentTime; s.buffer = noise(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(2600, t + .25); e.gain.setValueAtTime(.0001, t); e.gain.exponentialRampToValueAtTime(.22, t + .08); e.gain.exponentialRampToValueAtTime(.0001, t + .32); s.connect(f); f.connect(e); e.connect(bus()); s.start(t, Math.random()); s.stop(t + .4); },
                scrape() { burst(0, .14, 1200, 2, .07); },
                grain() { for (let i = 0; i < 4; i++) burst(i * .025, .02, R(6000, 9000), 8, .07); },
                ding() { tone(1568, 0, 1.2, 'sine', .22); tone(2349, 0, .8, 'sine', .08); },
                clink() { tone(2400, 0, .35, 'sine', .08); tone(3150, .01, .3, 'sine', .05); },
                step() { tone(880, 0, .12, 'sine', .07); tone(1320, .06, .16, 'sine', .06); },
                tada() { [784, 988, 1175, 1568].forEach((f, i) => tone(f, i * .1, .5, 'sine', .12)); },
                door() { tone(120, 0, .25, 'triangle', .1, 80); burst(0, .15, 600, 1, .06); }
            };
            let loop = null;
            function start(kind) {
                stopLoop(); if (!live()) return;
                try {
                    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), e = ac.createGain(); s.buffer = noise(); s.loop = true;
                    f.type = kind === 'sizzle' ? 'highpass' : kind === 'pour' ? 'bandpass' : 'lowpass'; f.frequency.value = kind === 'sizzle' ? 3800 : kind === 'pour' ? 700 : kind === 'hum' ? 260 : 400; f.Q.value = kind === 'pour' ? .8 : 1;
                    e.gain.value = .0001; s.connect(f); f.connect(e); e.connect(bus()); s.start();
                    const extra = []; if (kind === 'hum') { const o = ac.createOscillator(), g2 = ac.createGain(); o.frequency.value = 96; g2.gain.value = .025; o.connect(g2); g2.connect(bus()); o.start(); extra.push(o); }
                    e.gain.exponentialRampToValueAtTime(kind === 'sizzle' ? .05 : .06, ac.currentTime + .3);
                    loop = { s, e, extra, kind, lv: .5, pops: setInterval(() => { if (!loop) return; if (kind === 'sizzle' && Math.random() < .3 + loop.lv * .6) burst(0, .02, R(4500, 8500), 6, .05 + loop.lv * .12); if (kind === 'bubble' && Math.random() < .7) tone(R(180, 380), 0, .08, 'sine', .06, R(400, 700)); if (kind === 'pour' && Math.random() < .6) tone(R(280, 520), 0, .07, 'sine', .05, R(600, 900)); }, 90) };
                } catch (e) { loop = null; }
            }
            function level(x) { if (loop && ac) { loop.lv = x; try { loop.e.gain.setTargetAtTime(Math.max(.0001, (loop.kind === 'sizzle' ? .02 : .03) + x * .09), ac.currentTime, .15); } catch (e) { } } }
            function stopLoop() { if (!loop) return; const L = loop; loop = null; clearInterval(L.pops); try { L.e.gain.setTargetAtTime(.0001, ac.currentTime, .06); setTimeout(() => { try { L.s.stop(); L.extra.forEach(o => o.stop()); } catch (e) { } }, 250); } catch (e) { } }
            return { play(n, a) { if (!live()) return; try { K[n] && K[n](a); } catch (e) { } }, start, level, stop: stopLoop, loopKind: () => loop && loop.kind };
        }
        const speakers = kit({}, true);
        /* the film's own track: a MediaStream destination, never the speakers */
        function filmKit() { if (!ctx() || !ac.createMediaStreamDestination) return null; const node = ac.createMediaStreamDestination(); return { kit: kit({ node }, false), stream: node.stream }; }
        return { speakers, filmKit, ctx };
    })();

    /* ---------- food pictures: the kitchen's own SVG drawings, as images (raw, golden, browned) ---------- */
    const ART = {};
    function artImg(svg) {
        if (!svg) return null;
        if (ART[svg]) return ART[svg];
        const o = { ready: false, raw: null, gold: null, brown: null };
        ART[svg] = o;
        try {
            let s = String(svg).replace(/width="1em"/, 'width="128"').replace(/height="1em"/, 'height="128"');
            if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
            const im = new Image();
            im.onload = () => {
                try {
                    const mk = tint => { const c = D.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.drawImage(im, 0, 0, 128, 128); if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, 128, 128); } return c; };
                    o.raw = mk(''); o.gold = mk('rgba(200,128,36,.38)'); o.brown = mk('rgba(96,50,16,.6)'); o.ready = true;
                } catch (e) { }
            };
            im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
        } catch (e) { }
        return o;
    }

    /* ---------- the engine: one scene, one camera, steps ---------- */
    const SW = 360; /* the scene is 360 units wide; its height follows the screen (the film is 360 x 640) */
    const ST = { board: 0, vessel: 1, oven: 2, plate: 3 };
    function stationOf(t) { return t === 'slice' ? 'board' : t === 'plate' ? 'plate' : 'vessel'; }
    function Engine(o) {
        const E = this; Object.assign(E, { spec: o.spec, pl: o.plan, film: !!o.film, sfx: o.sfx, rm: !!o.rm, H: o.H || 640 });
        E.si = 0; E.st = {}; E.cam = { x: SW * ST[stationOf(E.pl.steps[0].t)], z: 1 }; E.bits = []; E.plateBits = []; E.parts = []; E.flyers = [];
        E.heat = 0; E.heatOn = false; E.cook = 0; E.swirl = 0; E.mixT = 0; E.oven = { door: 0, inside: 0, light: 0, timer: 0, run: false, dinged: false };
        E.t = 0; E.idle = 0; E.shake = 0; E.doneAll = false; E.beauty = 0; E.pan = { lift: 0, flip: 0 };
        E.ings = (E.spec.ings || []).map(g => Object.assign({}, g, { img: artImg(g.food), pk: artImg(g.pack || g.food) }));
        E.enter();
    }
    const EP = Engine.prototype;
    EP.step = function () { return this.pl.steps[this.si] || null; };
    EP.sc = function () { return clamp(this.H / 620, .7, 1.08); };
    EP.cy = function () { return this.H * (this.film ? .54 : .5); };
    /* scene units of a station to frame units */
    EP.toFrame = function (stn, x, y) { const s = this.sc(); return { x: ST[stn] * SW + SW / 2 + x * s - this.cam.x, y: this.cy() + y * s }; };
    EP.toLocal = function (fx, fy) { const s = this.sc(), stn = stationOf((this.step() || { t: 'plate' }).t); return { x: (fx + this.cam.x - ST[stn] * SW - SW / 2) / s, y: (fy - this.cy()) / s }; };
    EP.ing = function (i) { return this.ings[i] || { k: '', name: '', label: '' }; };
    EP.label = function () { const s = this.step(); if (!s || !s.i) return ''; return s.i.map(i => this.ing(i).label || this.ing(i).name).filter(Boolean).slice(0, 3).join(', '); };
    EP.say = function () {
        const s = this.step(); if (!s) return w('ready');
        const v = this.pl.vessel;
        switch (s.t) {
            case 'heat': return w('heat'); case 'pour': return w('pour'); case 'spoon': return w('spoon'); case 'sprinkle': return w('sprinkle');
            case 'slice': return w('slice'); case 'crack': return w('crack'); case 'drop': return w('drop'); case 'stir': return w('stir'); case 'mix': return w('mix'); case 'flip': return w('flip');
            case 'bake': return this.st.inside ? (this.oven.dinged ? w('out') : w('wait')) : (this.pl.method === 'fryer' ? w('bakeF') : w('bake'));
            case 'plate': return this.doneAll ? w('perfect') : w('plate');
        }
        return v;
    };
    EP.sub = function () { const s = this.step(); if (!s) return ''; if (s.t === 'heat') return this.pl.vessel === 'pot' ? w('boilS') : w('heatS'); if ((s.t === 'stir' || s.t === 'mix' || s.t === 'bake') && s.rest && s.rest.length && !this.st.restIn) return ''; return this.label(); };
    EP.btn = function () {
        const s = this.step(); if (!s) return '';
        return { heat: w('bHeat'), pour: w('bPour'), spoon: w('bSpoon'), sprinkle: w('bSprinkle'), slice: w('bSlice'), crack: w('bCrack'), drop: w('bDrop'),
            stir: w('bStir'), mix: w('bMix'), flip: w('bFlip'), bake: this.st.inside ? (this.oven.dinged ? w('bOut') : w('wait')) : w('bBake'), plate: w('bPlate') }[s.t] || '';
    };
    EP.holdKind = function () { const s = this.step(); return !!s && (s.t === 'pour' || s.t === 'sprinkle'); };
    EP.btnOff = function () { const s = this.step(); return !s || this.st.done || (s.t === 'bake' && this.st.inside && !this.oven.dinged); };
    /* a step starts */
    EP.enter = function () {
        const s = this.step(); this.st = { t0: this.t, prog: 0, n: 0 }; this.idle = 0;
        if (!s) return;
        if (s.t === 'slice') { const g = this.ing(s.i[0]); this.st.cuts = []; this.st.segs = [{ a: 0, b: 1, off: 0, v: 0 }]; this.st.g = g; this.st.knife = { x: 120, y: -10, a: -1.25, rest: true }; }
        if (s.t === 'drop') { this.st.items = []; s.i.forEach((ii, j) => { const n = s.i.length > 1 ? 2 : 4; for (let q = 0; q < n; q++) this.st.items.push({ ing: ii, x: -118 + (this.st.items.length % 4) * 22 + R(-4, 4), y: 196 - Math.floor(this.st.items.length / 4) * 16 + R(-3, 3), rot: R(-.5, .5), gone: false }); }); }
        if (s.t === 'crack') { this.st.cr = 0; this.st.egg = { x: 10, y: -170 }; }
        if (s.t === 'pour' || s.t === 'sprinkle') { this.st.hold = false; this.st.tilt = 0; }
        if (s.t === 'spoon') { this.st.dollops = 0; }
        if (s.t === 'stir' || s.t === 'mix') { this.st.lastA = null; this.st.spoon = null; this.st.auto = 0; }
        if (s.t === 'bake') { this.st.inside = false; }
        if ((s.t === 'stir' || s.t === 'mix' || s.t === 'bake') && s.rest && s.rest.length) this.restIn(s.rest);
        if (s.t === 'plate') { this.st.served = false; }
    };
    EP.next = function () {
        if (this.st.done) return; this.st.done = true; const me = this.si;
        setTimeout(() => { if (this.dead || this.si !== me) return; this.si++; this.sfx.play('step'); this.enter(); if (this.onStep) this.onStep(); }, this.film ? 380 : 650);
        if (this.onStep) this.onStep();
    };
    /* ---------- what lands in the vessel ---------- */
    const VES = { pan: [118, 94], pot: [112, 90], bowl: [120, 96], glass: [74, 64], tray: [130, 88] };
    EP.vr = function () { return VES[this.pl.vessel] || VES.bowl; };
    EP.cookable = function () { return this.pl.vessel === 'pan' || this.pl.vessel === 'tray' || this.pl.vessel === 'pot'; };
    EP.hot = function () { return this.heat > .5 && (this.pl.vessel === 'pan'); };
    EP.addBit = function (b) {
        const [rx, ry] = this.vr();
        const d = Math.hypot(b.x / rx, b.y / ry); if (d > .78) { b.x *= .78 / d; b.y *= .78 / d; }
        this.bits.push(Object.assign({ z: 0, vz: 0, rot: R(0, TAU), vr: R(-3, 3), sq: 0, sz: 30, kind: 'img', lag: R(.55, 1), born: this.t }, b));
    };
    EP.land = function (b) {
        if (this.hot()) { this.sfx.play('hiss', .7); this.sizzleKick = 1; for (let i = 0; i < (this.rm ? 2 : 7); i++) this.part('oil', b.x + R(-10, 10), b.y + R(-6, 6), { vx: R(-60, 60), vy: R(-90, -30), life: .5 }); }
        else if (b.kind === 'dollop' || b.kind === 'egg' || b.kind === 'pool') this.sfx.play('splat'); else this.sfx.play('plop');
        if (this.pl.vessel === 'pot') for (let i = 0; i < 5; i++) this.part('splash', b.x + R(-8, 8), b.y, { vx: R(-50, 50), vy: R(-120, -60), life: .45, col: 'rgba(200,225,240,.8)' });
        buzz(6);
    };
    /* pieces of a food, from its picture: n strips (a cut food) or whole small ones */
    EP.piecesOf = function (ii, n, whole) {
        const g = this.ing(ii), out = [];
        for (let j = 0; j < n; j++) {
            const a = whole ? 0 : j / n, b2 = whole ? 1 : (j + 1) / n;
            const half = whole ? 0 : j % 2;
            out.push({ kind: 'img', art: g.img, k: g.k, sx: a, sw: b2 - a, sy: whole ? 0 : half * .5, sh: whole ? 1 : .5, sz: whole ? 34 : 30 });
        }
        return out;
    };
    /* the rest of the ingredients drop in when the cooking starts */
    EP.restIn = function (rest) {
        this.st.restIn = true;
        rest.forEach((ii, j) => {
            const g = this.ing(ii), kind = /^(ice|eis|eiswürfel|hielo)\b/i.test(g.name || '') ? 'ice' : g.k === 'eggs' ? 'crack' : g.act === 'add' && !/^(mince|beef|chicken|turkey|pork|fish|salmon|shrimp|tofu)$/.test(g.k || '') ? addKind(g.k, g.name) : 'piece';
            setTimeout(() => {
                if (this.dead) return;
                if (kind === 'pour' || kind === 'spoon') this.addBit({ kind: kind === 'pour' ? 'pool' : 'dollop', k: g.k, x: R(-30, 30), y: R(-20, 20), r: 0, rT: kind === 'pour' ? (this.pl.vessel === 'pan' ? 34 : 52) : 20, col: liqOf(g.k, g.name)[0], a: liqOf(g.k, g.name)[1], z: 140, vz: 0 });
                else if (kind === 'sprinkle') this.sprinkleBurst(g, 14);
                else if (kind === 'ice') for (let q = 0; q < 4; q++) this.addBit({ kind: 'ice', x: R(-40, 40), y: R(-30, 30), z: R(120, 180), sz: R(20, 26) });
                else if (kind === 'crack') this.addBit({ kind: 'egg', x: R(-30, 30), y: R(-20, 20), z: 150, r: 6, rT: 40 });
                else this.piecesOf(ii, 3, g.act !== 'chop').forEach(p => this.addBit(Object.assign(p, { x: R(-70, 70), y: R(-50, 50), z: R(130, 200) })));
            }, j * 160);
        });
    };
    EP.sprinkleBurst = function (g, n) { const col = spiceCol(g.name || g.k); for (let i = 0; i < n; i++) this.addBit({ kind: 'grain', x: R(-60, 60), y: R(-45, 45), z: R(90, 180), col, sz: R(2.2, 3.6), quiet: true }); };
    EP.part = function (kind, x, y, o) { if (this.parts.length > 260) return; this.parts.push(Object.assign({ kind, x, y, vx: 0, vy: 0, life: .6, age: 0, r: 3, stn: stationOf((this.step() || { t: 'plate' }).t) }, o || {})); };

    /* ---------- actions (from a gesture, the button, or the film's own hand) ---------- */
    EP.act = function (a, p) {
        const s = this.step(); if (!s || this.st.done) return;
        this.idle = 0; p = p || {};
        const [rx, ry] = this.vr();
        if (s.t === 'heat' && a === 'tap') {
            this.heatOn = true; this.st.knobT = this.t; this.sfx.play('click'); setTimeout(() => !this.dead && this.sfx.play('fwoomp'), 120);
            this.sfx.start(this.pl.vessel === 'pot' ? 'bubble' : 'sizzle'); this.sfx.level(.15); buzz(14); setTimeout(() => !this.dead && this.next(), 900); this.st.done0 = true; return;
        }
        if (s.t === 'slice' && a === 'cut') return this.cut(p.f);
        if (s.t === 'crack' && a === 'tap') {
            this.st.cr++; this.sfx.play('crack'); buzz(16); this.shake = .25;
            if (this.st.cr >= 2) {
                this.st.open = this.t;
                const n = s.i.length > 1 || this.pl.form === 'pancakes' ? 2 : 1;
                for (let j = 0; j < n; j++) setTimeout(() => { if (!this.dead) this.addBit({ kind: 'egg', x: 10 + (j ? 34 : -6) * (n > 1 ? 1 : 0), y: -6 + j * 18, z: 170, r: 6, rT: n > 1 ? 34 : 42 }); }, 160 + j * 260);
                setTimeout(() => !this.dead && this.next(), 900 + (n - 1) * 260);
            }
            return;
        }
        if (s.t === 'drop' && (a === 'tap' || a === 'dropAt')) {
            const it = a === 'dropAt' ? p.item : this.st.items.find(x => !x.gone); if (!it || it.gone) return;
            it.gone = true; const g = this.ing(it.ing);
            const x = a === 'dropAt' ? clamp(p.x, -rx * .7, rx * .7) : R(-rx * .5, rx * .5), y = a === 'dropAt' ? clamp(p.y - 40, -ry * .6, ry * .6) : R(-ry * .4, ry * .4);
            const crumb = g.k === 'mince';
            if (a === 'tap') this.flyers.push({ art: g.img, from: this.toFrame('vessel', it.x, it.y), to: this.toFrame('vessel', x, y + 40 - 90), dur: .42, t: 0, h: 90, sz: 40, done: () => this.dropBits(g, it.ing, x, y, crumb) });
            else this.dropBits(g, it.ing, x, y, crumb, 60);
            this.sfx.play('swish');
            if (this.st.items.every(x2 => x2.gone)) setTimeout(() => !this.dead && this.next(), 700);
            return;
        }
        if (s.t === 'spoon' && a === 'tap') {
            if (this.st.dollops >= 4) return; this.st.dollops++; this.st.scoop = this.t; const g = this.ing(s.i[0]); const L = liqOf(g.k, g.name);
            setTimeout(() => { if (!this.dead) this.addBit({ kind: 'dollop', k: g.k, x: R(-45, 45), y: R(-30, 30), z: 120, r: 4, rT: this.pl.vessel === 'pan' ? R(18, 22) : R(30, 36), col: L[0], a: L[1] }); }, 180);
            this.sfx.play('scrape');
            if (this.st.dollops >= 4) setTimeout(() => !this.dead && this.next(), 750);
            return;
        }
        if ((s.t === 'pour' || s.t === 'sprinkle') && (a === 'holdOn' || a === 'holdOff')) {
            this.st.hold = a === 'holdOn';
            if (this.st.hold) { this.sfx.start(s.t === 'pour' ? 'pour' : 'none'); this.sfx.level(.5); } else if (this.sfx.loopKind() === 'pour' || this.sfx.loopKind() === 'none') { this.sfx.stop(); if (this.heatOn) this.sfx.start('sizzle'); }
            return;
        }
        if ((s.t === 'stir' || s.t === 'mix') && a === 'stir') return this.stir(p.d || 0, p.x, p.y);
        if ((s.t === 'stir' || s.t === 'mix') && a === 'auto') { this.st.auto += Math.PI; return; }
        if (s.t === 'flip' && a === 'flick') {
            if (this.pan.flip) return; this.pan.flip = this.t; this.sfx.play('whoosh'); buzz(12);
            setTimeout(() => { if (this.dead) return; this.cook = Math.max(this.cook, .78); this.sfx.play('hiss', 1); this.shake = .3; this.bits.forEach(b => { b.sq = 1; }); for (let i = 0; i < (this.rm ? 3 : 12); i++) this.part('oil', R(-60, 60), R(-40, 40), { vx: R(-90, 90), vy: R(-140, -40), life: .55 }); }, 620);
            setTimeout(() => !this.dead && this.next(), 1100);
            return;
        }
        if (s.t === 'bake' && (a === 'tap' || a === 'swipeUp')) {
            if (!this.st.inside) {
                this.st.inside = true; this.st.inT = this.t; this.sfx.play('door'); this.sfx.play('whoosh');
                setTimeout(() => { if (this.dead) return; this.oven.run = true; this.oven.light = 1; this.sfx.start('hum'); this.sfx.play('click'); if (this.onStep) this.onStep(); }, 900);
                if (this.onStep) this.onStep(); return;
            }
            if (this.oven.dinged && !this.st.outT) { this.st.outT = this.t; this.sfx.play('door'); this.sfx.stop(); this.oven.light = .4; setTimeout(() => !this.dead && this.next(), 900); }
            return;
        }
        if (s.t === 'plate' && (a === 'tap' || a === 'swipeDown')) {
            if (this.st.served) return; this.st.served = true; this.st.servedT = this.t; this.sfx.play('whoosh'); this.sfx.stop();
            this.serve(); return;
        }
    };
    EP.dropBits = function (g, ii, x, y, crumb, z) {
        if (crumb) { for (let q = 0; q < 7; q++) this.addBit({ kind: 'crumb', k: g.k, x: x + R(-26, 26), y: y + R(-18, 18), z: (z || 40) + R(0, 40), col: (COL[g.k] || COL.mince)[0], sz: R(6, 10) }); return; }
        this.addBit(Object.assign(this.piecesOf(ii, 1, true)[0], { x, y, z: z || 30, vz: -40, sz: 46 }));
    };
    EP.cut = function (f) {
        const st = this.st, g = st.g; if (st.cuts.length >= 4 || st.sliding) return;
        if (f == null) f = [.5, .28, .72, .14, .86][st.cuts.length];
        f = clamp(f, .14, .86); let guard = 0; while (st.cuts.some(c => Math.abs(c - f) < .09) && guard++ < 12) f = f + .1 > .86 ? f - .37 : f + .1;
        st.cuts.push(f); st.cuts.sort((a, b) => a - b); this.idle = 0;
        const c = [0].concat(st.cuts, [1]); st.segs = c.slice(0, -1).map((a, j) => ({ a, b: c[j + 1], off: (st.segs[j] || { off: 0 }).off, v: 0 }));
        this.sfx.play('chop'); buzz(14); this.shake = .12; st.chopT = this.t; st.knife.rest = false; st.knife.x = (f - .5) * 170; st.knife.cutY = this.t;
        const col = (COL[g.k] || ['#cfe8a8', '#cfe8a8'])[1];
        for (let i = 0; i < (this.rm ? 3 : 12); i++) this.part('juice', (f - .5) * 170, R(-30, 30) + 10, { vx: R(-140, 140), vy: R(-200, -40), life: R(.35, .7), col, r: R(1.5, 3.5), g: 500, stn: 'board' });
        if (st.cuts.length >= 4) {
            st.sliding = this.t;
            setTimeout(() => {
                if (this.dead) return; this.sfx.play('scrape'); const s = this.step(), ii = s.i[0];
                /* the pieces fly from the board into the pan, the camera follows */
                const pcs = this.piecesOf(ii, 10, false), [rx, ry] = this.vr();
                pcs.forEach((pc, j) => {
                    const seg = st.segs[Math.min(st.segs.length - 1, Math.floor(j / 2))], fx = ((seg.a + seg.b) / 2 - .5) * 170 + seg.off, tx = R(-rx * .6, rx * .6), ty = R(-ry * .5, ry * .5);
                    setTimeout(() => { if (this.dead) return; this.flyers.push({ art: g.img, sx: pc.sx, sw: pc.sw, sy: pc.sy, sh: pc.sh, from: this.toFrame('board', fx, 10 + (pc.sy ? 20 : -20)), toStn: 'vessel', tx, ty: ty + 40, dur: .55, t: 0, h: 120, sz: 30, done: () => { this.addBit(Object.assign(pc, { x: tx, y: ty, z: 0, vz: -60 })); this.land({ x: tx, y: ty, kind: 'img' }); } }); }, 300 + j * 45);
                });

                setTimeout(() => !this.dead && this.next(), 1300);
            }, 380);
        }
    };
    EP.stir = function (d, x, y) {
        const s = this.step(), st = this.st; d = clamp(d, -.6, .6); const ad = Math.abs(d); if (!ad) return;
        this.swirl += d; st.prog = Math.min(1, st.prog + ad / (TAU * (this.film ? 2.2 : 3)));
        const [rx, ry] = this.vr();
        this.bits.forEach(b => { if (b.z > 2) return; const nx = b.x / rx, ny = b.y / ry, r = Math.hypot(nx, ny), a = Math.atan2(ny, nx) + d * b.lag * (.6 + (1 - r) * .5); b.x = Math.cos(a) * r * rx; b.y = Math.sin(a) * r * ry; b.rot += d * b.lag; });
        if (s.t === 'stir' && this.cookable()) this.cook = Math.max(this.cook, st.prog * .72);
        if (s.t === 'mix') this.mixT = st.prog;
        st.n += ad; if (st.n > Math.PI) { st.n = 0; this.sfx.play('scrape'); }
        if (this.pl.vessel === 'pan' && Math.random() < ad * 3) this.part('steam', R(-50, 50), R(-30, 20), { vy: -40, life: 1.4, r: R(10, 18) });
        if (st.prog >= 1) { this.sfx.play('tada'); this.next(); }
    };
    EP.serve = function () {
        /* the food lands on the plate one piece after another, arranged in a mound, then herbs and the beauty shot */
        if (this.pl.vessel === 'glass') { setTimeout(() => { if (this.dead) return; this.sfx.play('clink'); for (let i = 0; i < 3; i++) this.bits.push({ kind: 'leaf', x: R(-20, 20), y: R(-16, 16), z: R(60, 100), vz: 0, rot: R(0, TAU), vr: R(-4, 4), sq: 0, sz: R(6, 9), born: this.t, quiet: true }); }, 500); setTimeout(() => { if (this.dead) return; this.doneAll = true; this.beautyT = this.t; this.sfx.play('tada'); buzz(25); if (this.onStep) this.onStep(); if (this.onDone) this.onDone(); }, 1300); return; }
        const src = this.bits.filter(b => !(b.kind === 'pool' && /^(oil|water|butter)$/.test(b.k || ''))).slice().sort((a, b) => (a.kind === 'pool' ? -1 : 0) - (b.kind === 'pool' ? -1 : 0)); this.bits = [];
        { let gr = 0; for (let i = src.length - 1; i >= 0; i--) if (src[i].kind === 'grain' && ++gr > 36) src.splice(i, 1); }
        const soft = src.filter(b => b.kind === 'pool' || b.kind === 'dollop');
        if (soft.length) { const b0 = soft[soft.length - 1]; let c = b0.col || '#f4efe4'; if (this.mixT && this.mixCol) c = mixHex(c, this.mixCol, this.mixT * .55); src.splice(0, src.length, { kind: 'pool', k: b0.k, col: c, a: 1, rT: 66, r: 66, born: this.t, sz: 60 }, ...src.filter(b => soft.indexOf(b) < 0).map(b => Object.assign(b, { sz: (b.sz || 30) * (b.kind === 'grain' ? 1 : 1.35) }))); }
        else src.forEach(b => { if (b.kind !== 'grain') b.sz = (b.sz || 30) * 1.35; });
        let n = 0; const solids = src.filter(b => b.kind !== 'pool' && b.kind !== 'grain' && b.kind !== 'dollop').length;
        src.forEach((b, j) => {
            const k = b.kind === 'pool' || b.kind === 'dollop' ? 0 : n++, ang = k * 2.4, rad = b.kind === 'pool' ? 0 : b.kind === 'grain' ? R(0, 60) : Math.sqrt(k / Math.max(1, solids)) * 62;
            const nb = Object.assign({}, b, { x: Math.cos(ang) * rad + (b.kind === 'pool' ? R(-10, 10) : 0), y: Math.sin(ang) * rad * .8, z: 160 + Math.min(j, 30) * 4, vz: 0, born: this.t, landed: b.kind === 'grain' ? 1 : 0 });
            if (b.kind === 'pool') nb.r = nb.rT = Math.min(70, (b.rT || 50) * .9);
            setTimeout(() => { if (this.dead) return; this.plateBits.push(nb); }, b.kind === 'grain' ? R(200, 700) : 120 + Math.min(k, 24) * 35);
        });
        const garnishT = 300 + Math.min(n, 24) * 35;
        setTimeout(() => { if (this.dead) return; this.sfx.play('grain'); for (let i = 0; i < 9; i++) this.plateBits.push({ kind: 'leaf', x: R(-55, 55), y: R(-38, 38), z: R(80, 150), vz: 0, rot: R(0, TAU), vr: R(-4, 4), sq: 0, sz: R(5, 8), born: this.t }); }, garnishT + 200);
        setTimeout(() => { if (this.dead) return; this.sfx.play('clink'); this.doneAll = true; this.beautyT = this.t; this.sfx.play('tada'); buzz(25); if (this.onStep) this.onStep(); if (this.onDone) this.onDone(); }, garnishT + 700);
    };
    /* ---------- time ---------- */
    EP.update = function (dt) {
        dt = Math.min(dt, .05); this.t += dt; this.idle += dt;
        const s = this.step(), st = this.st;
        /* camera */
        let want = 'vessel';
        if (!s || this.doneAll) want = 'plate';
        else if (s.t === 'slice') want = st.sliding && this.t - st.sliding > .55 ? 'vessel' : 'board';
        else if (s.t === 'bake') want = st.inside && !(st.outT && this.t - st.outT > .7) ? 'oven' : 'vessel';
        else if (s.t === 'plate') want = st.served ? 'plate' : 'vessel';
        const tx = ST[want] * SW; this.cam.x = this.rm ? tx : this.cam.x + (tx - this.cam.x) * Math.min(1, dt * 4.2);
        this.cam.z = this.doneAll ? Math.min(1.12, this.cam.z + dt * .05) : 1;
        this.shake = Math.max(0, this.shake - dt);
        /* heat */
        this.heat = clamp(this.heat + (this.heatOn ? dt * 1.2 : -dt * .5), 0, 1);
        this.sizzleKick = Math.max(0, (this.sizzleKick || 0) - dt * 1.5);
        if (this.heatOn && this.sfx.loopKind() === 'sizzle') this.sfx.level(clamp(.15 + this.bits.length * .03 + this.sizzleKick * .6 + (s && s.t === 'stir' && this.idle < .3 ? .2 : 0), 0, 1));
        /* hold actions */
        if (s && (s.t === 'pour' || s.t === 'sprinkle')) {
            st.tilt += ((st.hold ? 1 : 0) - st.tilt) * Math.min(1, dt * 8);
            if (st.hold && st.tilt > .6 && !st.done) {
                st.prog = Math.min(1, st.prog + dt / (this.film ? .9 : 1.4)); this.idle = 0;
                const g = this.ing(s.i[0]);
                if (s.t === 'pour') {
                    let pool = this.bits.find(b => b.kind === 'pool' && b.k === g.k && b.n === g.name); const L = liqOf(g.k, g.name);
                    if (!pool) { pool = { kind: 'pool', k: g.k, n: g.name, x: 0, y: 0, z: 0, r: 4, rT: 4, col: g.k === 'oil' || g.k === 'butter' ? L[0] : L[0], a: L[1] }; this.addBit(pool); if (this.hot()) this.sfx.play('hiss', .5); }
                    pool.rT = 10 + st.prog * (this.pl.vessel === 'glass' ? 50 : g.k === 'oil' || g.k === 'butter' ? 58 : this.pl.vessel === 'pan' ? 40 : 74);
                    if (Math.random() < dt * 20) this.part('drop', R(-8, 8), R(-6, 6), { vx: R(-40, 40), vy: R(-70, -20), life: .35, col: L[0], r: 2, g: 300 });
                } else {
                    st.gAcc = (st.gAcc || 0) + dt * 40; while (st.gAcc > 1) { st.gAcc--; s.i.forEach(ii => { const gg = this.ing(ii); this.addBit({ kind: 'grain', x: R(-60, 60), y: R(-40, 40), z: R(110, 140), col: spiceCol(gg.name || gg.k), sz: R(2, 3.4), quiet: true }); }); }
                    if (Math.random() < dt * 8) this.sfx.play('grain');
                }
                if (st.prog >= 1) { st.hold = false; if (this.sfx.loopKind() === 'pour' || this.sfx.loopKind() === 'none') { this.sfx.stop(); if (this.heatOn) this.sfx.start('sizzle'); } this.next(); }
            }
        }
        /* the film's hand and the button's automatic stir */
        if (s && (s.t === 'stir' || s.t === 'mix') && st.auto > 0 && !st.done) { const d = Math.min(st.auto, dt * 9); st.auto -= d; st.autoA = (st.autoA || 0) + d; this.stir(d); }
        /* oven */
        const ov = this.oven;
        if (ov.run && !ov.dinged) { ov.timer = Math.min(1, ov.timer + dt / (this.film ? 2.2 : 3.2)); this.cook = Math.max(this.cook, ov.timer * .8); if (ov.timer >= 1) { ov.dinged = true; ov.run = false; this.sfx.stop(); this.sfx.play('ding'); buzz(30); if (this.onStep) this.onStep(); } }
        ov.door = clamp(ov.door + ((s && s.t === 'bake' && st.inside && this.t - st.inT < .8) || (s && s.t === 'bake' && st.outT) ? dt * 3 : -dt * 3), 0, 1);
        /* bits: fall, bounce, squash, spread */
        const fall = arr => arr.forEach(b => {
            if (b.z > 0 || b.vz) { b.vz -= 900 * dt; b.z += b.vz * dt; b.rot += (b.vr || 0) * dt; if (b.z <= 0) { b.z = 0; if (b.vz < -160 && b.kind !== 'pool' && b.kind !== 'grain') { b.vz = -b.vz * .28; b.sq = 1; if (!b.landed) { b.landed = 1; if (arr === this.bits) this.land(b); else if (!b.quiet && b.kind !== 'leaf') this.sfx.play(b.kind === 'pool' || b.kind === 'dollop' ? 'splat' : 'plop'); } } else { b.vz = 0; if (!b.landed) { b.landed = 1; b.sq = 1; if (arr === this.bits && !b.quiet) this.land(b); } } } }
            b.sq = Math.max(0, (b.sq || 0) - dt * 4);
            if (b.rT != null && b.z <= 0) b.r += (b.rT - b.r) * Math.min(1, dt * 5);
        });
        fall(this.bits); fall(this.plateBits);
        /* particles */
        for (const q of this.parts) { q.age += dt; q.x += q.vx * dt; q.y += q.vy * dt; if (q.g) q.vy += q.g * dt; if (q.kind === 'steam' || q.kind === 'smoke') q.vx += Math.sin(this.t * 2 + q.y * .05) * 8 * dt; }
        this.parts = this.parts.filter(q => q.age < q.life);
        /* ambient: oil bubbles and steam in a hot pan, bubbles in the pot */
        if (this.heat > .3 && !this.rm) {
            const [rx, ry] = this.vr(), stn = 'vessel';
            if (this.pl.vessel === 'pan' && this.bits.length && Math.random() < dt * (6 + this.bits.length)) { const a = R(0, TAU), r = Math.sqrt(Math.random()) * .7; this.part('bubble', Math.cos(a) * r * rx, Math.sin(a) * r * ry, { life: R(.25, .5), r: R(1.5, 3.5), stn }); }
            if (this.pl.vessel === 'pot' && Math.random() < dt * 18 * this.heat) { const a = R(0, TAU), r = Math.sqrt(Math.random()) * .75; this.part('bubble', Math.cos(a) * r * rx, Math.sin(a) * r * ry, { life: R(.3, .6), r: R(2.5, 6), stn, pot: 1 }); }
            if ((this.cook > .15 || this.pl.vessel === 'pot') && Math.random() < dt * 4 * this.heat) this.part('steam', R(-50, 50), R(-30, 10), { vy: -36, life: 1.8, r: R(12, 22), stn });
        }
        if (this.doneAll && !this.rm && this.cookable() && Math.random() < dt * 3) this.part('steam', R(-40, 40), R(-30, 0), { vy: -30, life: 2, r: R(14, 24), stn: 'plate' });
        /* flyers */
        for (const f of this.flyers) { f.t += dt / f.dur; if (f.t >= 1 && !f.fin) { f.fin = true; if (f.done) f.done(); } }
        this.flyers = this.flyers.filter(f => !f.fin);
        /* the slices spread apart */
        if (s && s.t === 'slice') { const n = st.segs.length; st.segs.forEach((sg, j) => { const want2 = (j - (n - 1) / 2) * (st.sliding ? 0 : 7); sg.v += (want2 - sg.off) * 120 * dt; sg.v *= Math.pow(.02, dt); sg.off += sg.v * dt; }); }
        if (this.drv) this.drv(dt);
    };

    /* ---------- drawing ---------- */
    let COUNTER = null, WOOD = null;
    function counterTile() {
        if (COUNTER) return COUNTER; const c = D.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
        /* 25 Dec 2026 (the rooms redesign): the worktop is the room's dark teal. It is written as pixels, not as a fill colour, because the
           app's Dark look (true-black.js) draws every dark blue-green canvas fill as grey, and the room itself stays teal in that look. */
        try { const im = g.createImageData(256, 256), d = im.data; for (let y = 0, o = 0; y < 256; y++) for (let x = 0; x < 256; x++, o += 4) { const k = Math.abs(x + y - 255) / 255; d[o] = 23 - 6 * k; d[o + 1] = 68 - 14 * k; d[o + 2] = 80 - 15 * k; d[o + 3] = 255; } g.putImageData(im, 0, 0); }
        catch (e) { const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, '#174450'); gr.addColorStop(1, '#113641'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }
        for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,' + R(.02, .08) + ')' : 'rgba(0,0,0,' + R(.05, .18) + ')'; g.fillRect(R(0, 256), R(0, 256), R(.6, 2), R(.6, 2)); }
        g.strokeStyle = 'rgba(255,255,255,.035)'; g.lineWidth = 1.2; for (let i = 0; i < 4; i++) { g.beginPath(); let x = R(0, 256), y = 0; g.moveTo(x, y); while (y < 256) { x += R(-14, 14); y += R(8, 20); g.lineTo(x, y); } g.stroke(); }
        return (COUNTER = c);
    }
    let WALL = null;
    function wallTile() { if (WALL) return WALL; const c = D.createElement('canvas'); c.width = c.height = 4; const g = c.getContext('2d'); try { const im = g.createImageData(4, 4), d = im.data; for (let o = 0; o < d.length; o += 4) { d[o] = 11; d[o + 1] = 39; d[o + 2] = 50; d[o + 3] = 255; } g.putImageData(im, 0, 0); } catch (e) { g.fillStyle = '#0b2732'; g.fillRect(0, 0, 4, 4); } return (WALL = c); }
    function woodTile() {
        if (WOOD) return WOOD; const c = D.createElement('canvas'); c.width = 320; c.height = 240; const g = c.getContext('2d');
        const gr = g.createLinearGradient(0, 0, 0, 240); gr.addColorStop(0, '#d6a26a'); gr.addColorStop(1, '#b98048'); g.fillStyle = gr; g.fillRect(0, 0, 320, 240);
        for (let i = 0; i < 46; i++) { g.strokeStyle = 'rgba(110,62,24,' + R(.06, .2) + ')'; g.lineWidth = R(.6, 2); g.beginPath(); const y = R(0, 240); g.moveTo(0, y); for (let x = 0; x <= 320; x += 20) g.lineTo(x, y + Math.sin(x * .02 + i) * R(1, 4)); g.stroke(); }
        for (let i = 0; i < 26; i++) { g.strokeStyle = 'rgba(80,40,10,.18)'; g.lineWidth = .7; g.beginPath(); const x = R(20, 300), y = R(20, 220); g.moveTo(x, y); g.lineTo(x + R(10, 40), y + R(-4, 4)); g.stroke(); }
        return (WOOD = c);
    }
    EP.drawBg = function (g, Wd, H) {
        const tile = counterTile(), ox = -((this.cam.x * .9) % 256);
        for (let x = ox - 256; x < Wd + 256; x += 256) for (let y = 0; y < H; y += 256) g.drawImage(tile, x, y);
        /* the back wall: dark tiles and a light from above. 25 Dec 2026 (the rooms redesign): worktop, wall and light are the room's
           dark teal instead of grey-black with a warm lamp; the food, the board, the pan and the tools keep their own colours */
        const wallH = Math.max(40, this.cy() - 250 * this.sc());
        if (wallH > 20) {
            g.drawImage(wallTile(), 0, 0, Wd, wallH);
            g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; const tx = -((this.cam.x * .6) % 44);
            for (let y = 10; y < wallH; y += 22) { g.beginPath(); g.moveTo(0, y); g.lineTo(Wd, y); g.stroke(); for (let x = tx + ((y / 22) % 2 ? 22 : 0); x < Wd; x += 44) { g.beginPath(); g.moveTo(x, y - 22); g.lineTo(x, y); g.stroke(); } }
            const lg = g.createLinearGradient(0, wallH - 8, 0, wallH + 10); lg.addColorStop(0, 'rgba(0,0,0,.6)'); lg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = lg; g.fillRect(0, wallH - 8, Wd, 18);
            g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(0, wallH, Wd, 2);
        }
        const L = g.createRadialGradient(Wd * .5, H * .3, 10, Wd * .5, H * .45, H * .8); L.addColorStop(0, 'rgba(190,255,240,.13)'); L.addColorStop(.5, 'rgba(150,240,225,.04)'); L.addColorStop(1, 'rgba(2,20,28,.5)'); g.fillStyle = L; g.fillRect(0, 0, Wd, H);
    };
    function shadow(g, x, y, rx, ry, a) { const q = g.createRadialGradient(x, y, 0, x, y, rx); q.addColorStop(0, 'rgba(0,0,0,' + (a || .45) + ')'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(1, ry / rx); g.translate(-x, -y); g.fillStyle = q; g.beginPath(); g.arc(x, y, rx, 0, TAU); g.fill(); g.restore(); }
    function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, TAU); }
    /* one food piece (a strip of its picture), browned as it cooks */
    EP.drawPiece = function (g, b, x, y, cook) {
        const a = b.art; const sz = b.sz || 30;
        g.save(); g.translate(x, y); g.rotate(b.rot || 0); const q = b.sq || 0; g.scale(1 + q * .25, 1 - q * .22);
        if (b.kind === 'img' && a && a.ready) {
            const sx = (b.sx || 0) * 128, sw = Math.max(4, (b.sw || 1) * 128), sy = (b.sy || 0) * 128, sh = Math.max(4, (b.sh || 1) * 128), k = sz / 128 * (b.sw && b.sw < 1 ? 1.6 : 1);
            const dw = sw * k, dh = sh * k;
            g.drawImage(a.raw, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh);
            if (cook > 0) { const c1 = Math.min(1, cook * 1.6); g.globalAlpha = c1; g.drawImage(a.gold, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh); if (cook > .6) { g.globalAlpha = (cook - .6) * 1.2; g.drawImage(a.brown, sx, sy, sw, sh, -dw / 2, -dh / 2, dw, dh); } g.globalAlpha = 1; }
        } else if (b.kind === 'crumb') {
            const c = mixHex(b.col || '#c9404c', '#6b3a1f', Math.min(1, cook * 1.3)); g.fillStyle = c; g.beginPath(); const r = sz / 2; for (let i = 0; i < 7; i++) { const an = i / 7 * TAU, rr2 = r * (.7 + ((i * 37) % 5) / 10); g.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2 * .8); } g.closePath(); g.fill();
            g.fillStyle = 'rgba(255,255,255,.18)'; ell(g, -r * .3, -r * .3, r * .3, r * .2); g.fill();
        } else if (b.kind === 'ice') { g.fillStyle = 'rgba(225,245,255,.55)'; rr(g, -sz / 2, -sz / 2, sz, sz, 5); g.fill(); g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; rr(g, -sz / 3, -sz / 3, sz / 3, sz / 6, 2); g.fill();
        } else if (b.kind === 'grain') { g.fillStyle = b.col; ell(g, 0, 0, sz * .6, sz * .45); g.fill(); }
        else if (b.kind === 'leaf') { g.fillStyle = '#4f9a3f'; g.beginPath(); g.moveTo(-sz, 0); g.quadraticCurveTo(0, -sz * .8, sz, 0); g.quadraticCurveTo(0, sz * .8, -sz, 0); g.fill(); g.strokeStyle = '#7cc06a'; g.lineWidth = .8; g.beginPath(); g.moveTo(-sz * .8, 0); g.lineTo(sz * .8, 0); g.stroke(); }
        else if (b.kind === 'img') { g.fillStyle = (COL[b.k] || ['#9bd36a'])[0]; rr(g, -sz / 3, -sz / 3, sz / 1.5, sz / 1.5, 5); g.fill(); }
        g.restore();
    };
    EP.drawSoft = function (g, b, x, y, cook) {
        const q = b.sq || 0;
        if (b.kind === 'pool') {
            const r = b.r || 4, col = b.col, a = b.a == null ? .9 : b.a; let c = col; if (this.mixT && this.pl.vessel !== 'pan') c = mixHex(col, this.mixCol || col, this.mixT * .55);
            g.save(); g.translate(x, y); g.rotate(this.swirl * .5); g.fillStyle = hexA(c, a); g.beginPath();
            for (let i = 0; i <= 24; i++) { const an = i / 24 * TAU, rr2 = r * (1 + Math.sin(an * 3 + b.born * 7) * .06 + Math.sin(an * 5) * .03); g.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2 * .82); } g.fill();
            g.strokeStyle = hexA('#ffffff', b.k === 'oil' ? .28 : .18); g.lineWidth = 1.4; g.beginPath(); g.arc(0, 0, r * .55, -.4, 1.2); g.stroke(); g.beginPath(); g.arc(0, 0, r * .3, 2.4, 3.6); g.stroke();
            if (b.k === 'oil' && this.heat > .3) { g.globalAlpha = .25 + Math.sin(this.t * 9) * .1; g.strokeStyle = '#fff2c0'; g.beginPath(); g.arc(R(-2, 2), 0, r * .7, 4, 5.2); g.stroke(); g.globalAlpha = 1; }
            g.restore(); return;
        }
        if (b.kind === 'dollop') {
            const r = b.r || 4; let c = b.col || '#f6f3ec'; if (this.mixT && this.pl.vessel !== 'pan') c = mixHex(c, this.mixCol || c, this.mixT * .55);
            g.save(); g.translate(x, y); g.scale(1 + q * .35, 1 - q * .3); g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 10; i++) { const an = i / 10 * TAU; const rr2 = r * (1 + Math.sin(an * 4 + b.born * 5) * .08); g.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2 * .8); } g.fill(); g.strokeStyle = 'rgba(60,40,20,.16)'; g.lineWidth = 1.5; g.stroke();
            g.fillStyle = 'rgba(255,255,255,.55)'; ell(g, -r * .3, -r * .35, r * .35, r * .18); g.fill(); g.fillStyle = 'rgba(0,0,0,.06)'; ell(g, r * .15, r * .3, r * .6, r * .2); g.fill(); g.restore(); return;
        }
        if (b.kind === 'egg') {
            const r = b.r || 6, form = this.pl.form, ck = cook;
            g.save(); g.translate(x, y); g.scale(1 + q * .3, 1 - q * .25);
            if ((form === 'scramble') && ck > .3) { for (let i = 0; i < 9; i++) { const an = i * 2.3, d = (i % 3) * r * .3; g.fillStyle = mixHex('#f7d969', '#e0a93a', Math.min(1, (ck - .3) * 1.4)); ell(g, Math.cos(an) * d, Math.sin(an) * d * .8, r * .32, r * .24); g.fill(); } g.restore(); return; }
            if ((form === 'pancakes' || form === 'omelette') && ck > .25) { const top = this.pan.flip ? mixHex('#e9b45a', '#b8742e', Math.min(1, ck)) : mixHex('#f6d061', '#e8b04a', ck); g.fillStyle = top; ell(g, 0, 0, r * 1.05, r * .86); g.fill(); g.fillStyle = 'rgba(255,255,255,.18)'; ell(g, -r * .3, -r * .3, r * .4, r * .2); g.fill(); g.fillStyle = 'rgba(120,70,20,.25)'; for (let i = 0; i < 5; i++) { ell(g, Math.cos(i * 1.7) * r * .5, Math.sin(i * 1.7) * r * .4, 2, 1.5); g.fill(); } g.restore(); return; }
            const white = ck > .4 ? mixHex('#fbfaf7', '#e8c48a', Math.min(.6, (ck - .4))) : '#fbfaf7';
            g.fillStyle = white; g.beginPath(); for (let i = 0; i <= 14; i++) { const an = i / 14 * TAU, rr2 = r * (1 + Math.sin(an * 3 + b.born * 3) * .12); g.lineTo(Math.cos(an) * rr2, Math.sin(an) * rr2 * .82); } g.fill();
            if (ck > .5) { g.strokeStyle = 'rgba(170,110,40,.5)'; g.lineWidth = 2.5; g.stroke(); }
            g.fillStyle = '#ffb81f'; ell(g, r * .08, -r * .04, r * .34, r * .3); g.fill(); g.fillStyle = 'rgba(255,255,255,.6)'; ell(g, -r * .02, -r * .14, r * .1, r * .06); g.fill();
            g.restore();
        }
    };
    EP.drawBits = function (g, arr, cook, cx, cy) {
        const order = { pool: 0, egg: 1, dollop: 2, crumb: 3, img: 4, ice: 5, grain: 6, leaf: 7 };
        const list = arr.slice().sort((a, b) => (order[a.kind] - order[b.kind]) || (a.z > 0) - (b.z > 0) || a.y - b.y);
        for (const b of list) {
            const x = cx + b.x, y = cy + b.y - b.z * .9;
            if (b.z > 4 && b.kind !== 'grain' && b.kind !== 'leaf') shadow(g, cx + b.x, cy + b.y, (b.sz || b.rT || 20) * .55, (b.sz || b.rT || 20) * .3, .25);
            if (b.kind === 'pool' || b.kind === 'dollop' || b.kind === 'egg') this.drawSoft(g, b, x, y, cook); else this.drawPiece(g, b, x, y, b.kind === 'grain' || b.kind === 'leaf' ? 0 : cook);
        }
    };
    EP.drawParts = function (g, stn) {
        for (const q of this.parts) {
            if (q.stn !== stn) continue; const k = q.age / q.life;
            if (q.kind === 'steam' || q.kind === 'smoke') { g.fillStyle = q.kind === 'smoke' ? 'rgba(60,60,60,' + (.25 * (1 - k)) + ')' : 'rgba(255,255,255,' + (.16 * Math.sin(k * Math.PI)) + ')'; ell(g, q.x, q.y + 40, q.r * (1 + k), q.r * (1 + k) * .8); g.fill(); }
            else if (q.kind === 'bubble') { g.strokeStyle = q.pot ? 'rgba(230,245,255,' + (.7 * (1 - k)) + ')' : 'rgba(255,240,190,' + (.7 * (1 - k)) + ')'; g.lineWidth = 1; ell(g, q.x, q.y + 40, q.r * (.5 + k), q.r * (.5 + k) * .8); g.stroke(); }
            else if (q.kind === 'oil' || q.kind === 'splash' || q.kind === 'drop') { g.fillStyle = q.col || 'rgba(255,230,150,' + (.9 * (1 - k)) + ')'; g.globalAlpha = 1 - k; ell(g, q.x, q.y + 40, q.r || 2, q.r || 2); g.fill(); g.globalAlpha = 1; }
            else if (q.kind === 'juice') { g.globalAlpha = 1 - k * .7; g.fillStyle = q.col; ell(g, q.x, q.y, q.r, q.r); g.fill(); g.globalAlpha = 1; }
            else if (q.kind === 'spark') { g.globalAlpha = 1 - k; g.fillStyle = '#fff6c8'; g.save(); g.translate(q.x, q.y); g.rotate(k * 3); g.fillRect(-q.r, -.8, q.r * 2, 1.6); g.fillRect(-.8, -q.r, 1.6, q.r * 2); g.restore(); g.globalAlpha = 1; }
        }
    };
    /* the stations */
    EP.drawBoard = function (g) {
        const s = this.step(), st = this.st, slicing = s && s.t === 'slice';
        shadow(g, 0, 40, 190, 60, .55);
        g.fillStyle = '#7a4c22'; rr(g, -152, -88, 304, 214, 26); g.fill();
        g.save(); rr(g, -152, -98, 304, 210, 26); g.clip(); g.drawImage(woodTile(), -160, -100, 320, 220); g.restore();
        g.strokeStyle = 'rgba(255,240,210,.25)'; g.lineWidth = 2; rr(g, -151, -97, 302, 208, 25); g.stroke();
        g.fillStyle = 'rgba(60,30,10,.35)'; ell(g, 120, -70, 9, 7); g.fill();
        if (slicing && st.g) {
            const a = st.g.img; const size = 170;
            if (a && a.ready && !(st.sliding && this.t - st.sliding > .3)) {
                shadow(g, 0, 50, 90, 22, .35);
                const n = st.segs.length;
                st.segs.forEach((sg, j) => {
                    const sx = sg.a * 128, sw = (sg.b - sg.a) * 128; if (sw < 1) return;
                    const dx = -size / 2 + sg.a * size + sg.off, rot = n > 1 ? (j - (n - 1) / 2) * .03 : 0;
                    g.save(); g.translate(dx + (sg.b - sg.a) * size / 2, 10); g.rotate(rot); g.drawImage(a.raw, sx, 0, sw, 128, -(sg.b - sg.a) * size / 2, -size / 2, (sg.b - sg.a) * size, size);
                    if (j > 0) { g.fillStyle = hexA((COL[st.g.k] || ['', '#e8f0c8'])[1], .55); g.fillRect(-(sg.b - sg.a) * size / 2, -size * .32, 2.5, size * .64); }
                    g.restore();
                });
            }
            /* the knife */
            const k = st.knife; let kx = k.x, ky = k.y, ka = k.a; if (k.rest) { kx = 118; ky = -6; ka = -1.3; }
            if (st.chopT && this.t - st.chopT < .18 && k.rest === false && !k.follow) { ky = -40 + 60 * ((this.t - st.chopT) / .18); ka = -Math.PI / 2 + .1; }
            drawKnife(g, kx, ky, ka);
        } else drawKnife(g, 118, -6, -1.3);
        this.drawParts(g, 'board');
    };
    function drawKnife(g, x, y, a) {
        g.save(); g.translate(x, y); g.rotate(a);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(-70, 10); g.lineTo(30, 8); g.lineTo(30, 18); g.quadraticCurveTo(-30, 22, -70, 10); g.fill();
        const bl = g.createLinearGradient(0, -10, 0, 10); bl.addColorStop(0, '#f2f4f7'); bl.addColorStop(.6, '#c9ced6'); bl.addColorStop(1, '#9aa2ad');
        g.fillStyle = bl; g.beginPath(); g.moveTo(-78, 4); g.quadraticCurveTo(-40, -12, 28, -10); g.lineTo(28, 8); g.quadraticCurveTo(-30, 12, -78, 4); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-74, 2); g.quadraticCurveTo(-36, -10, 26, -8); g.stroke();
        g.fillStyle = '#26262a'; rr(g, 28, -9, 56, 18, 7); g.fill(); g.fillStyle = '#c9a24a'; [40, 56, 72].forEach(cx => { ell(g, cx, 0, 2, 2); g.fill(); });
        g.restore();
    }
    EP.drawHob = function (g) {
        const v = this.pl.vessel; const [rx, ry] = this.vr();
        if (v === 'pan' || v === 'pot') {
            shadow(g, 0, 60, 200, 120, .4);
            g.fillStyle = '#0b0b0d'; rr(g, -170, -130, 340, 330, 26); g.fill(); g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1.5; g.stroke();
            const hg = g.createLinearGradient(-170, -130, 170, 200); hg.addColorStop(0, 'rgba(255,255,255,.06)'); hg.addColorStop(.4, 'rgba(255,255,255,0)'); g.fillStyle = hg; rr(g, -170, -130, 340, 330, 26); g.fill();
            /* the ring glows when it is on */
            g.save(); g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 2; ell(g, 0, 40, rx + 22, ry + 18); g.stroke();
            if (this.heat > 0) { g.shadowColor = 'rgba(255,90,20,' + this.heat + ')'; g.shadowBlur = 24 * this.heat; g.strokeStyle = 'rgba(255,' + (80 + 60 * this.heat) + ',30,' + (.85 * this.heat) + ')'; g.lineWidth = 6; ell(g, 0, 40, rx + 20, ry + 16); g.stroke(); }
            g.restore();
            /* the knob */
            const s = this.step(), kx = 128, ky = 176, turned = this.heatOn ? Math.min(1, (this.t - (this.st.knobT || this.t)) * 5 + (this.st.knobT == null ? 1 : 0)) : 0;
            shadow(g, kx, ky + 8, 30, 12, .5);
            const kg = g.createRadialGradient(kx - 8, ky - 8, 2, kx, ky, 26); kg.addColorStop(0, '#5a5c63'); kg.addColorStop(1, '#1d1e22'); g.fillStyle = kg; ell(g, kx, ky, 24, 24); g.fill();
            g.save(); g.translate(kx, ky); g.rotate(-1.2 + turned * 2.2); g.fillStyle = '#d9dce2'; rr(g, -4, -20, 8, 26, 4); g.fill(); g.restore();
            g.fillStyle = this.heatOn ? '#ff6a2a' : 'rgba(255,255,255,.2)'; ell(g, kx - 30, ky - 22, 3, 3); g.fill();
            if (s && s.t === 'heat' && !this.heatOn && !this.film) { g.strokeStyle = 'rgba(255,162,94,' + (.5 + Math.sin(this.t * 5) * .3) + ')'; g.lineWidth = 3; ell(g, kx, ky, 32, 32); g.stroke(); }
        } else { shadow(g, 0, 70, 170, 70, .45); }
    };
    EP.drawVessel = function (g, cx, cy, cook, scale) {
        const v = this.pl.vessel, [rx, ry] = this.vr(); scale = scale || 1;
        g.save(); g.translate(cx, cy); g.scale(scale, scale);
        const lift = this.pan.flip ? Math.sin(clamp((this.t - this.pan.flip) / .7, 0, 1) * Math.PI) : 0;
        if (v === 'pan') {
            g.translate(0, -lift * 18);
            g.fillStyle = '#18181b'; rr(g, rx - 10, 10, 150, 26, 12); g.save(); g.translate(rx + 60, 23); g.rotate(.45); g.fillStyle = '#1c1c20'; rr(g, -70, -12, 150, 24, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, -66, -10, 140, 6, 3); g.fill(); g.restore();
            const og = g.createLinearGradient(-rx, -ry, rx, ry); og.addColorStop(0, '#6b6e76'); og.addColorStop(.5, '#3a3c42'); og.addColorStop(1, '#202125'); g.fillStyle = og; ell(g, 0, 0, rx + 10, ry + 9); g.fill();
            const ig = g.createRadialGradient(-rx * .3, -ry * .4, 5, 0, 0, rx); ig.addColorStop(0, '#3a3b41'); ig.addColorStop(1, '#1b1c20'); g.fillStyle = ig; ell(g, 0, 3, rx, ry); g.fill();
            if (this.heat > .2) { g.fillStyle = 'rgba(255,120,40,' + (this.heat * .06) + ')'; ell(g, 0, 3, rx, ry); g.fill(); }
            g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(0, 0, rx + 8, ry + 7, 0, 3.6, 5.4); g.stroke();
        } else if (v === 'pot') {
            g.fillStyle = '#8d939c'; rr(g, -rx - 34, -8, 30, 16, 8); g.fill(); rr(g, rx + 4, -8, 30, 16, 8); g.fill();
            const og = g.createLinearGradient(-rx, 0, rx, 0); og.addColorStop(0, '#9aa1ab'); og.addColorStop(.35, '#e6e9ee'); og.addColorStop(.7, '#aeb4bd'); og.addColorStop(1, '#7c838d'); g.fillStyle = og; ell(g, 0, 0, rx + 10, ry + 9); g.fill();
            g.fillStyle = '#5d636c'; ell(g, 0, 4, rx, ry); g.fill();
            const wc = mixHex('#aac8d6', this.mixCol || '#c9a36a', Math.min(.7, cook)), wg = g.createRadialGradient(0, 10, 5, 0, 10, rx); wg.addColorStop(0, hexA(wc, .88)); wg.addColorStop(1, hexA(mixHex(wc, '#3a4a55', .35), .92)); g.fillStyle = wg; ell(g, 0, 10, rx - 6, ry - 6); g.fill();
            g.strokeStyle = 'rgba(255,255,255,' + (.15 + this.heat * .15) + ')'; g.lineWidth = 1.2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(Math.sin(this.t * 2 + i) * 6, 10, rx * (.3 + i * .18), ry * (.3 + i * .18), 0, this.t * (.5 + i * .2), this.t * (.5 + i * .2) + 1.2); g.stroke(); }
        } else if (v === 'tray') {
            const tw = rx * 2.1, th = ry * 2.1; g.fillStyle = 'rgba(0,0,0,.35)'; rr(g, -tw / 2 + 6, -th / 2 + 10, tw, th, 16); g.fill();
            g.fillStyle = '#2d2f35'; rr(g, -tw / 2, -th / 2, tw, th, 16); g.fill(); g.fillStyle = '#3c3f46'; rr(g, -tw / 2 + 8, -th / 2 + 8, tw - 16, th - 16, 10); g.fill();
            g.fillStyle = mixHex('#dcc8a2', '#b98a52', cook * .6); rr(g, -tw / 2 + 16, -th / 2 + 14, tw - 32, th - 28, 4); g.fill();
            g.strokeStyle = 'rgba(0,0,0,.08)'; g.lineWidth = 1; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(-tw / 2 + 20 + i * 50, -th / 2 + 16); g.lineTo(-tw / 2 + 40 + i * 50, th / 2 - 16); g.stroke(); }
        } else if (v === 'glass') {
            g.fillStyle = 'rgba(255,255,255,.08)'; ell(g, 0, 0, rx + 6, ry + 6); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; ell(g, 0, 0, rx + 6, ry + 6); g.stroke();
            g.fillStyle = 'rgba(200,230,255,.08)'; ell(g, 0, 4, rx - 2, ry - 2); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 3.7, 4.6); g.stroke();
        } else {
            const og = g.createLinearGradient(-rx, -ry, rx, ry); og.addColorStop(0, '#5f7fa8'); og.addColorStop(1, '#22344f'); g.fillStyle = og; ell(g, 0, 0, rx + 12, ry + 11); g.fill();
            const ig = g.createRadialGradient(-rx * .2, -ry * .3, 5, 0, 8, rx); ig.addColorStop(0, '#3d5476'); ig.addColorStop(1, '#1b2940'); g.fillStyle = ig; ell(g, 0, 6, rx, ry); g.fill();
            g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, rx + 10, ry + 9, 0, 3.5, 5.6); g.stroke();
        }
        /* the food inside; on a flip it flies up and turns */
        g.save();
        if (v === 'pan') { g.beginPath(); g.ellipse(0, 3, rx, ry, 0, 0, TAU); if (!lift) g.clip(); }
        if (lift) { const k = clamp((this.t - this.pan.flip) / .7, 0, 1); g.translate(0, -Math.sin(k * Math.PI) * 120); g.scale(1, Math.cos(k * TAU) * .9 + .1 * Math.sign(Math.cos(k * TAU) || 1)); }
        this.drawBits(g, this.bits, this.cookable() ? cook : 0, 0, 4);
        g.restore();
        if (v === 'glass') { g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(-rx * .45, -ry * .2, rx * .15, ry * .55, -.3, 0, TAU); g.fill(); }
        g.restore();
    };
    EP.drawVesselStation = function (g) {
        const s = this.step(), st = this.st;
        this.drawHob(g);
        const inOven = this.oven.inside || (s && s.t === 'bake' && st.inside);
        if (!(inOven) && !(s && s.t === 'plate' && st.served) && !(this.doneAll)) this.drawVessel(g, 0, 40, this.cook);
        this.drawParts(g, 'vessel');
        if (!s) return;
        /* what is held above the vessel */
        if (s.t === 'pour' || s.t === 'sprinkle') {
            const ii = s.i[0], gg = this.ing(ii), im = gg.pk || gg.img, tilt = st.tilt;
            const px = 70 - tilt * 40, py = -150 + tilt * 30, ang = tilt * (s.t === 'pour' ? -1.9 : -2.5) + (s.t === 'sprinkle' && st.hold ? Math.sin(this.t * 30) * .18 : 0);
            g.save(); g.translate(px, py); g.rotate(ang); shadow(g, 0, 40, 40, 10, .25);
            if (im && im.ready) g.drawImage(im.raw, -48, -48, 96, 96); g.restore();
            if (s.t === 'pour' && st.hold && tilt > .5) {
                const L = liqOf(gg.k, gg.name), sx = px + 44 * Math.sin(ang), sy = py - 44 * Math.cos(ang); g.strokeStyle = hexA(L[0], Math.min(1, L[1] + .25)); g.lineCap = 'round'; g.lineWidth = gg.k === 'oil' ? 5 : 8;
                g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx - 14, sy + 10, sx - 16 + Math.sin(this.t * 25) * 1.5, 44); g.stroke();
                g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sx - 2, sy + 2); g.quadraticCurveTo(sx - 16, sy + 12, sx - 18, 44); g.stroke();
            }
            if (s.t === 'sprinkle' && st.hold && tilt > .5) for (let i = 0; i < 6; i++) { g.fillStyle = spiceCol(gg.name || gg.k); const yy = ((this.t * 400 + i * 37) % 160); ell(g, px - 30 + Math.sin(i * 9) * 20, py + 20 + yy, 1.6, 1.6); g.fill(); }
        }
        if (s.t === 'spoon') {
            const gg = this.ing(s.i[0]), im = gg.pk || gg.img; g.save(); g.translate(96, -150); shadow(g, 0, 44, 46, 12, .3); if (im && im.ready) g.drawImage(im.raw, -50, -50, 100, 100); g.restore();
            const k = st.scoop ? clamp((this.t - st.scoop) / .35, 0, 1) : 1, sx = 96 - k * 96, sy = -150 + Math.sin(k * Math.PI) * -30 + k * 120;
            drawSpoon(g, sx + 18, sy - 6, -.7, st.scoop && k < 1 ? liqOf(gg.k, gg.name)[0] : null);
        }
        if (s.t === 'crack' && !(st.open && this.t - st.open > .7)) {
            const e = st.egg, op = st.open ? clamp((this.t - st.open) / .4, 0, 1) : 0, sh = this.shake > 0 ? Math.sin(this.t * 80) * 3 : 0;
            g.save(); g.translate(e.x + sh, e.y); shadow(g, 0, 210, 30, 10, .25);
            const eg = g.createRadialGradient(-10, -14, 4, 0, 0, 40); eg.addColorStop(0, '#fffaf0'); eg.addColorStop(1, '#e8d2ae');
            if (!op) { g.fillStyle = eg; g.beginPath(); g.ellipse(0, 0, 30, 38, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.7)'; ell(g, -10, -14, 6, 10); g.fill();
                if (st.cr >= 1) { g.strokeStyle = '#8a6a3a'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-30, 2); [-22, -4, -14, 5, -6, -3, 2, 6, 10, -3, 18, 4, 26, -2, 30, 1].forEach((v2, j, arr) => { if (j % 2 === 0) g.lineTo(v2, arr[j + 1]); }); g.stroke(); } }
            else { [-1, 1].forEach(sd => { g.save(); g.translate(sd * op * 26, -op * 10); g.rotate(sd * op * .9); g.fillStyle = eg; g.beginPath(); g.ellipse(0, 0, 30, 38, 0, sd < 0 ? Math.PI * .5 : -Math.PI * .5, sd < 0 ? Math.PI * 1.5 : Math.PI * .5); g.closePath(); g.fill(); g.restore(); }); }
            g.restore();
        }
        if (s.t === 'drop') {
            for (const it of st.items) { if (it.gone || it.drag) continue; const gg = this.ing(it.ing); shadow(g, it.x, it.y + 14, 20, 6, .35); if (gg.k === 'mince') { g.fillStyle = '#c9404c'; rr(g, it.x - 18, it.y - 12, 36, 24, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.2)'; rr(g, it.x - 14, it.y - 10, 20, 6, 3); g.fill(); } else if (gg.img && gg.img.ready) { g.save(); g.translate(it.x, it.y); g.rotate(it.rot); g.drawImage(gg.img.raw, -22, -22, 44, 44); g.restore(); } }
            const d = st.items.find(x => x.drag); if (d) { const gg = this.ing(d.ing); shadow(g, d.x, d.y + 40, 22, 7, .3); if (gg.img && gg.img.ready) g.drawImage(gg.img.raw, d.x - 28, d.y - 28, 56, 56); }
        }
        if ((s.t === 'stir' || s.t === 'mix') && !st.done) {
            const sp = st.spoon || { x: Math.cos((st.autoA || 0) - Math.PI / 2) * 60, y: 40 + Math.sin((st.autoA || 0) - Math.PI / 2) * 46 };
            if (st.spoon || st.autoA) drawSpoon(g, sp.x, sp.y - 10, -.9, null, true);
        }
        if (s.t === 'stir' || s.t === 'mix') { /* the ring that fills while you stir */ const p = st.prog; if (p > 0 && p < 1) { g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 5; ell(g, 0, 40, this.vr()[0] + 32, this.vr()[1] + 28); g.stroke(); g.strokeStyle = this.cookable() ? mixHex('#ffd27a', '#ff8a3a', p) : '#9fe3ff'; g.lineCap = 'round'; g.beginPath(); g.ellipse(0, 40, this.vr()[0] + 32, this.vr()[1] + 28, 0, -Math.PI / 2, -Math.PI / 2 + p * TAU); g.stroke(); } }
    };
    function drawSpoon(g, x, y, a, load, big) {
        g.save(); g.translate(x, y); g.rotate(a); const k = big ? 1.25 : 1; g.scale(k, k);
        g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, 6, -1, 110, 9, 4); g.fill();
        g.fillStyle = '#b9824a'; rr(g, 4, -5, 110, 9, 4.5); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; rr(g, 8, -4, 100, 2.5, 1.2); g.fill();
        g.fillStyle = '#c99358'; ell(g, -8, 0, 18, 12); g.fill(); g.fillStyle = 'rgba(80,40,10,.25)'; ell(g, -8, 1, 13, 8); g.fill();
        if (load) { g.fillStyle = load; ell(g, -8, -2, 12, 8); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; ell(g, -11, -5, 4, 2); g.fill(); }
        g.restore();
    }
    EP.drawOven = function (g) {
        const fryer = this.pl.method === 'fryer', ov = this.oven, s = this.step(), st = this.st;
        const inn = s && s.t === 'bake' && st.inside, k = inn ? clamp((this.t - st.inT) / .8, 0, 1) : 0, out = st.outT ? clamp((this.t - st.outT) / .7, 0, 1) : 0;
        if (fryer) {
            shadow(g, 0, 210, 150, 40, .5);
            const bg = g.createLinearGradient(-130, -230, 130, 200); bg.addColorStop(0, '#34363c'); bg.addColorStop(1, '#151619'); g.fillStyle = bg; rr(g, -130, -230, 260, 430, 60); g.fill();
            g.fillStyle = '#0c0c0e'; rr(g, -70, -200, 140, 54, 14); g.fill(); g.fillStyle = ov.run || ov.dinged ? '#ffb15c' : '#555'; g.font = '700 30px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillText(ov.run || ov.dinged ? clk(ov.timer) : '200°', 0, -163);
            g.fillStyle = '#1e1f23'; rr(g, -110, -110, 220, 230, 30); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; rr(g, -100, -100, 200, 8, 4); g.fill();
            g.fillStyle = 'rgba(10,10,12,.9)'; rr(g, -80, -80, 160, 110, 18); g.fill();
            if (inn && !out) { g.save(); rr(g, -80, -80, 160, 110, 18); g.clip(); g.fillStyle = 'rgba(255,140,40,' + (ov.light * .18) + ')'; g.fillRect(-80, -80, 160, 110); g.save(); g.translate(0, -25); g.scale(.5, .5); this.drawBits(g, this.bits, this.cook, 0, 0); g.restore(); g.restore(); }
            g.fillStyle = '#2a2b30'; rr(g, -50, 60, 100, 24, 12); g.fill();
        } else {
            shadow(g, 0, 220, 190, 40, .5);
            const bg = g.createLinearGradient(0, -240, 0, 210); bg.addColorStop(0, '#2c2e34'); bg.addColorStop(1, '#17181b'); g.fillStyle = bg; rr(g, -168, -240, 336, 450, 20); g.fill();
            g.fillStyle = '#0c0c0e'; rr(g, -150, -226, 300, 56, 12); g.fill();
            g.fillStyle = ov.run || ov.dinged ? '#ffb15c' : '#59595f'; g.font = '700 28px ui-monospace, Menlo, monospace'; g.textAlign = 'center'; g.fillText(ov.run || ov.dinged ? clk(ov.timer) : '180°', 0, -188);
            [-110, 110].forEach(x => { g.fillStyle = '#3a3c42'; ell(g, x, -198, 16, 16); g.fill(); g.fillStyle = '#c9ccd2'; rr(g, x - 2.5, -212, 5, 14, 2); g.fill(); });
            g.fillStyle = '#c9ccd2'; rr(g, -120, -150, 240, 12, 6); g.fill();
            g.fillStyle = '#0a0a0c'; rr(g, -140, -128, 280, 300, 14); g.fill();
            const win = [-118, -104, 236, 210];
            g.save(); rr(g, win[0], win[1], win[2], win[3], 10); g.clip();
            const lg = g.createRadialGradient(0, -20, 10, 0, 0, 180); lg.addColorStop(0, 'rgba(255,170,70,' + (ov.light * .55) + ')'); lg.addColorStop(1, 'rgba(120,40,10,' + (ov.light * .25) + ')'); g.fillStyle = '#121214'; g.fillRect(win[0], win[1], win[2], win[3]); g.fillStyle = lg; g.fillRect(win[0], win[1], win[2], win[3]);
            g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(win[0], -40 + i * 56); g.lineTo(win[0] + win[2], -40 + i * 56); g.stroke(); }
            if (inn && k > .4 && !(out > .5)) { g.save(); g.translate(0, 10); g.scale(.62, .5); this.drawVesselTray(g); g.restore(); }
            if (ov.run && !this.rm) { g.strokeStyle = 'rgba(255,120,40,' + (.5 + Math.sin(this.t * 6) * .2) + ')'; g.lineWidth = 3; g.beginPath(); g.moveTo(-100, 90); for (let x = -100; x <= 100; x += 10) g.lineTo(x, 90 + Math.sin(x * .3 + this.t * 8) * 3); g.stroke(); }
            g.restore();
            g.fillStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(win[0] + 20, win[1]); g.lineTo(win[0] + 90, win[1]); g.lineTo(win[0] + 30, win[1] + win[3]); g.lineTo(win[0] - 40, win[1] + win[3]); g.closePath(); g.fill();
            /* the door swings open while the tray goes in or comes out */
            if (ov.door > .02) { g.fillStyle = 'rgba(20,20,22,' + (.9 * ov.door) + ')'; rr(g, -150, 160 - ov.door * 10, 300, ov.door * 70, 10); g.fill(); g.fillStyle = 'rgba(201,204,210,' + ov.door + ')'; rr(g, -110, 170 + ov.door * 40, 220, 8, 4); g.fill(); }
        }
        /* the tray on its way in or out */
        if (inn && k < .8) { g.save(); g.translate(0, 120 - k * 140); g.scale(1 - k * .4, 1 - k * .5); g.globalAlpha = 1 - Math.max(0, k - .6) * 4; this.drawVesselTray(g); g.restore(); }
        if (out) { g.save(); g.translate(0, -20 + out * 150); g.scale(.6 + out * .4, .5 + out * .5); this.drawVesselTray(g); g.restore(); }
        this.drawParts(g, 'oven');
    };
    EP.drawVesselTray = function (g) { this.drawVessel(g, 0, 0, this.cook); };
    function clk(t) { const s = Math.max(0, Math.round((1 - t) * 12 * 60)), m = Math.floor(s / 60); return String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
    EP.drawPlate = function (g) {
        /* a linen mat, the plate, a fork */
        g.save(); g.fillStyle = 'rgba(232,222,204,.10)'; rr(g, -170, -150, 340, 330, 22); g.fill(); g.strokeStyle = 'rgba(232,222,204,.16)'; g.lineWidth = 1; for (let i = -160; i < 170; i += 9) { g.beginPath(); g.moveTo(i, -150); g.lineTo(i, 180); g.stroke(); } g.restore();
        if (this.doneAll && !this.rm) { /* light rays behind the dish */ g.save(); g.translate(0, 30); g.rotate(this.t * .15); for (let i = 0; i < 12; i++) { g.rotate(TAU / 12); g.fillStyle = 'rgba(255,220,150,' + (.07 * Math.min(1, (this.t - this.beautyT) * 2)) + ')'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-26, -320); g.lineTo(26, -320); g.closePath(); g.fill(); } g.restore(); }
        if (this.pl.vessel === 'glass') { shadow(g, 0, 50, 110, 80, .5); g.fillStyle = '#6b4a2e'; ell(g, 0, 44, 96, 78); g.fill(); g.fillStyle = '#7d5836'; ell(g, 0, 40, 92, 74); g.fill(); this.drawVessel(g, 0, 36, 0); this.drawParts(g, 'plate'); return; }
        shadow(g, 0, 52, 175, 120, .55);
        g.fillStyle = '#c9c7c1'; rr(g, 150, -60, 10, 160, 5); g.fill(); [152, 156, 160].forEach(x => { g.fillRect(x - 3, -88, 2, 34); });
        const og = g.createLinearGradient(-140, -110, 140, 150); og.addColorStop(0, '#ffffff'); og.addColorStop(1, '#d9d5cc'); g.fillStyle = og; ell(g, 0, 30, 142, 116); g.fill();
        const ig = g.createRadialGradient(-30, 0, 10, 0, 34, 110); ig.addColorStop(0, '#fbfaf7'); ig.addColorStop(1, '#e6e1d7'); g.fillStyle = ig; ell(g, 0, 34, 104, 84); g.fill();
        g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 2; ell(g, 0, 34, 104, 84); g.stroke();
        this.drawBits(g, this.plateBits, this.cookable() ? this.cook : 0, 0, 34);
        this.drawParts(g, 'plate');
        if (this.doneAll && !this.rm) for (let i = 0; i < 3; i++) { const k = ((this.t * .6 + i / 3) % 1); g.globalAlpha = Math.sin(k * Math.PI); g.fillStyle = '#fff6c8'; const x = Math.cos(i * 2.1 + this.t) * 90, y = -40 + Math.sin(i * 1.7) * 30 - k * 20; g.save(); g.translate(x, y); g.rotate(k * 2); g.fillRect(-7, -1, 14, 2); g.fillRect(-1, -7, 2, 14); g.restore(); g.globalAlpha = 1; }
    };
    EP.draw = function (g, Wd, H) {
        this.H = H;
        g.save(); this.drawBg(g, Wd, H);
        const s = this.sc(), cy = this.cy(), sh = this.shake > 0 && !this.rm ? Math.sin(this.t * 90) * this.shake * 10 : 0;
        if (this.cam.z !== 1) { g.translate(Wd / 2, cy); g.scale(this.cam.z, this.cam.z); g.translate(-Wd / 2, -cy); }
        const stations = [['board', this.drawBoard], ['vessel', this.drawVesselStation], ['oven', this.drawOven], ['plate', this.drawPlate]];
        for (const [stn, fn] of stations) {
            if (stn === 'oven' && this.pl.vessel !== 'tray') continue;
            const ox = ST[stn] * SW - this.cam.x; if (ox < -SW * 1.1 || ox > SW * 1.1) continue;
            g.save(); g.translate(ox + SW / 2 + sh, cy); g.scale(s, s); fn.call(this, g); g.restore();
        }
        /* flying pieces (board to pan, item to bowl) */
        for (const f of this.flyers) {
            const k = ease(f.t), to = f.to || this.toFrame(f.toStn, f.tx, f.ty), x = f.from.x + (to.x - f.from.x) * k, y = f.from.y + (to.y - f.from.y) * k - Math.sin(k * Math.PI) * f.h * s;
            const a = f.art; if (!a || !a.ready) continue; const sz = (f.sz || 30) * s * (f.sw && f.sw < 1 ? 1.6 : 1);
            const sx = (f.sx || 0) * 128, sw = (f.sw || 1) * 128, sy = (f.sy || 0) * 128, shh = (f.sh || 1) * 128;
            g.save(); g.translate(x, y); g.rotate(k * 4); g.drawImage(a.raw, sx, sy, sw, shh, -sw / 128 * sz / 2, -shh / 128 * sz / 2, sw / 128 * sz, shh / 128 * sz); g.restore();
        }
        /* the hint finger (never in the film) */
        if (!this.film && this.idle > 1.6 && !(this.st && this.st.done) && this.step()) this.drawHint(g, s, cy);
        g.restore();
    };
    EP.hintPath = function (k) {
        const s = this.step(), st = this.st; if (!s) return null;
        switch (s.t) {
            case 'heat': return { stn: 'vessel', x: 128, y: 176, press: k };
            case 'slice': return { stn: 'board', x: (([.5, .28, .72, .14][st.cuts.length] || .5) - .5) * 170, y: -90 + ease(k) * 200, trail: 1 };
            case 'crack': return { stn: 'vessel', x: 10, y: -160, press: k };
            case 'drop': { const it = st.items.find(x => !x.gone); if (!it) return null; return { stn: 'vessel', x: it.x + (0 - it.x) * ease(k), y: it.y + (20 - it.y) * ease(k), trail: 1 }; }
            case 'spoon': return { stn: 'vessel', x: 0, y: 30, press: k };
            case 'pour': case 'sprinkle': return { stn: 'vessel', x: 40, y: 60, hold: 1, press: Math.min(1, k * 3) };
            case 'stir': case 'mix': return { stn: 'vessel', x: Math.cos(k * TAU) * 62, y: 40 + Math.sin(k * TAU) * 48, trail: 1 };
            case 'flip': return { stn: 'vessel', x: 0, y: 140 - ease(k) * 200, trail: 1 };
            case 'bake': return st.inside ? (this.oven.dinged ? { stn: 'oven', x: 0, y: 40, press: k } : null) : { stn: 'vessel', x: 0, y: 140 - ease(k) * 200, trail: 1 };
            case 'plate': return st.served ? null : { stn: 'vessel', x: 0, y: -40 + ease(k) * 200, trail: 1 };
        }
        return null;
    };
    EP.drawHint = function (g, s, cy) {
        const k = ((this.idle - 1.6) % 1.5) / 1.5, p = this.hintPath(k); if (!p) return;
        const fr = this.toFrame(p.stn, p.x, p.y);
        g.save(); g.globalAlpha = Math.min(1, (this.idle - 1.6) * 3) * (k > .9 ? (1 - k) * 10 : 1);
        if (p.trail) { const q = this.hintPath(Math.max(0, k - .12)), f2 = this.toFrame(q.stn, q.x, q.y); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(f2.x, f2.y); g.lineTo(fr.x, fr.y); g.stroke(); }
        if (p.press != null) { g.strokeStyle = 'rgba(255,255,255,' + (.7 * (1 - p.press)) + ')'; g.lineWidth = 3; ell(g, fr.x, fr.y, 14 + p.press * 22, 14 + p.press * 22); g.stroke(); }
        /* 25 Dec 2026 (the rooms redesign, tester): the pointing hand is drawn (white, the room's dark outline), not an emoji glyph that
           looks different on every phone: one finger whose tip is the spot to touch, and the hand under it */
        const hy = fr.y + (p.press != null ? Math.sin(p.press * Math.PI) * 4 : 0);
        g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 8; g.fillStyle = '#fff'; g.strokeStyle = '#06262b'; g.lineWidth = 2.5; g.lineJoin = 'round';
        rr(g, fr.x - 9, hy + 24, 32, 26, 10); g.fill(); g.shadowBlur = 0; g.stroke();
        rr(g, fr.x - 7, hy + 2, 14, 34, 7); g.fill(); g.stroke(); g.fillRect(fr.x - 5.6, hy + 25.5, 11.2, 12);
        g.lineWidth = 2; g.beginPath(); g.moveTo(fr.x + 9, hy + 26); g.lineTo(fr.x + 9, hy + 36); g.moveTo(fr.x + 16, hy + 27); g.lineTo(fr.x + 16, hy + 36); g.stroke();
        g.restore();
    };

    /* ---------- gestures ---------- */
    EP.down = function (x, y) {
        const s = this.step(); if (!s || this.st.done) return; const L = this.toLocal(x, y), st = this.st; this.idle = 0;
        this.ptr = { x, y, x0: x, y0: y, t0: this.t, L0: L, last: L, moved: 0, si: this.si };
        if (s.t === 'slice') { st.knife.rest = false; st.knife.follow = true; st.knife.x = L.x; st.knife.y = L.y; }
        if (s.t === 'drop') { const it = st.items.filter(i => !i.gone).sort((a, b) => Math.hypot(a.x - L.x, a.y - L.y) - Math.hypot(b.x - L.x, b.y - L.y))[0]; if (it && Math.hypot(it.x - L.x, it.y - L.y) < 60) { it.drag = true; it.ox = it.x; it.oy = it.y; this.ptr.item = it; this.sfx.play('plop'); } }
        if (s.t === 'pour' || s.t === 'sprinkle') this.act('holdOn');
        if (s.t === 'stir' || s.t === 'mix') { st.spoon = { x: L.x, y: L.y }; st.lastA = Math.atan2((L.y - 40) / this.vr()[1], L.x / this.vr()[0]); }
    };
    EP.move = function (x, y) {
        const P = this.ptr; if (!P || P.si !== this.si) return; const s = this.step(), st = this.st; if (!s) return; const L = this.toLocal(x, y), last = P.last; P.moved += Math.hypot(x - P.x, y - P.y); P.x = x; P.y = y; this.idle = 0;
        if (s.t === 'slice' && !st.sliding) {
            const a = Math.atan2(L.y - last.y, L.x - last.x); st.knife.x = L.x; st.knife.y = L.y; if (Math.hypot(L.x - last.x, L.y - last.y) > 2) st.knife.a = Math.abs(a) > Math.PI / 2 ? a + Math.PI : a;
            /* the knife went through the food's middle line: cut right there */
            const cy0 = 10; if ((last.y - cy0) * (L.y - cy0) <= 0 && L.y !== last.y && !P.cut) { const xx = last.x + (L.x - last.x) * (cy0 - last.y) / (L.y - last.y); if (xx > -95 && xx < 95) { P.cut = true; this.sfx.play('swish'); this.cut((xx + 85) / 170); } }
        }
        if (s.t === 'drop' && P.item) { P.item.x = L.x; P.item.y = L.y - 30; }
        if (s.t === 'stir' || s.t === 'mix') { st.spoon = { x: L.x, y: L.y }; const a = Math.atan2((L.y - 40) / this.vr()[1], L.x / this.vr()[0]); if (st.lastA != null) { let d = a - st.lastA; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; this.stir(d, L.x, L.y); } st.lastA = a; }
        P.last = L;
    };
    EP.up = function (x, y) {
        const P = this.ptr; this.ptr = null; const s = this.step(), st = this.st; if (!P || !s || P.si !== this.si) { if (s && (s.t === 'pour' || s.t === 'sprinkle') && st.hold) this.act('holdOff'); return; }
        const dy = y - P.y0, dx = x - P.x0, quick = this.t - P.t0 < .6, tap = P.moved < 12, L = this.toLocal(x, y);
        if (s.t === 'slice') { st.knife.follow = false; if (tap && !st.sliding) this.cut(); else if (!P.cut && P.moved > 40 && !st.sliding) this.cut(); st.knife.rest = true; }
        else if (s.t === 'heat') { if (tap) this.act('tap'); }
        else if (s.t === 'crack' || s.t === 'spoon') { if (tap || P.moved < 40) this.act('tap'); }
        else if (s.t === 'drop') { const it = P.item; if (it) { it.drag = false; const [rx, ry] = this.vr(); if (Math.hypot(it.x / rx, (it.y + 30 - 40) / ry) < 1.15 || (tap)) { if (tap) { it.x = it.ox; it.y = it.oy; this.act('tap'); } else this.act('dropAt', { item: it, x: it.x, y: it.y + 30 }); } else { it.x = it.ox; it.y = it.oy; } } else if (tap) this.act('tap'); }
        else if (s.t === 'pour' || s.t === 'sprinkle') this.act('holdOff');
        else if (s.t === 'stir' || s.t === 'mix') { st.spoon = null; if (tap) this.act('auto'); }
        else if (s.t === 'flip') { if ((dy < -30 && quick) || tap) this.act('flick'); }
        else if (s.t === 'bake') { if (!st.inside) { if (dy < -30 || tap) this.act('swipeUp'); } else if (tap || P.moved < 30) this.act('tap'); }
        else if (s.t === 'plate') { if (dy > 30 || tap) this.act('swipeDown'); }
        void dx; void L;
    };
    /* the big button: the same as the gesture */
    EP.button = function (phase) {
        const s = this.step(); if (!s || this.st.done) return;
        if (s.t === 'pour' || s.t === 'sprinkle') { this.act(phase === 'down' ? 'holdOn' : 'holdOff'); return; }
        if (phase !== 'click') return;
        ({ heat: () => this.act('tap'), slice: () => this.cut(), crack: () => this.act('tap'), drop: () => this.act('tap'), spoon: () => this.act('tap'), stir: () => this.act('auto'), mix: () => this.act('auto'),
            flip: () => this.act('flick'), bake: () => this.act(this.st.inside ? 'tap' : 'swipeUp'), plate: () => this.act('swipeDown') }[s.t] || (() => { }))();
    };
    /* the film's own hand: plays every step by itself */
    function autoDriver(E) {
        let t = 0, si = -1, fired = {};
        return dt => {
            if (E.si !== si) { si = E.si; t = 0; fired = {}; }
            t += dt; const s = E.step(); if (!s || E.st.done) return;
            const once = (k, at, fn) => { if (t >= at && !fired[k]) { fired[k] = 1; fn(); } };
            switch (s.t) {
                case 'heat': once('h', .35, () => E.act('tap')); break;
                case 'slice': [.3, .55, .8, 1.05].forEach((at, j) => once('c' + j, at, () => { E.st.knife.rest = false; E.st.knife.x = ([.5, .28, .72, .14][j] - .5) * 170; E.cut([.5, .28, .72, .14][j]); })); break;
                case 'crack': once('a', .3, () => E.act('tap')); once('b', .65, () => E.act('tap')); break;
                case 'drop': for (let j = 0; j < 8; j++) once('d' + j, .25 + j * .22, () => E.act('tap')); break;
                case 'spoon': for (let j = 0; j < 4; j++) once('s' + j, .2 + j * .3, () => E.act('tap')); break;
                case 'pour': case 'sprinkle': once('p', .15, () => E.act('holdOn')); break;
                case 'stir': case 'mix': if (t > .15) { const d = dt * 7.5; E.st.autoA = (E.st.autoA || 0) + d; E.stir(d); } break;
                case 'flip': once('f', .35, () => E.act('flick')); break;
                case 'bake': once('b', .3, () => E.act('swipeUp')); if (E.oven.dinged) { if (!fired.dingT) fired.dingT = t; if (t - fired.dingT > .45) once('oo', 0, () => E.act('tap')); } break;
                case 'plate': once('pl', .3, () => E.act('swipeDown')); break;
            }
        };
    }

    /* ---------- the page: canvas, the one instruction, the one button; the finished dish; the clip ---------- */
    let G = null; /* the running game */
    const MIMES = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    function pickMime() { const MR = W.MediaRecorder; if (!MR) return null; if (typeof MR.isTypeSupported !== 'function') return ''; for (const m of MIMES) { try { if (MR.isTypeSupported(m)) return m; } catch (e) { } } return ''; }
    function canFilm() { try { return !!(W.MediaRecorder && pickMime() !== null && D.createElement('canvas').captureStream); } catch (e) { return false; } }
    function html(spec) {
        return '<div class="cg" role="group" aria-label="' + esc(w('game') + ': ' + spec.title) + '"><div class="cg-stage"><canvas class="cg-cv" aria-hidden="true"></canvas><video class="cg-vid" hidden playsinline muted loop></video></div>' +
            '<div class="cg-panel"><div class="cg-dots" aria-hidden="true"></div><p class="cg-say" aria-live="polite"><b></b><small></small></p><button type="button" class="cg-do"></button></div></div>';
    }
    function panel() {
        if (!G) return; const E = G.E, r = G.root, s = E.step();
        const dots = r.querySelector('.cg-dots'), n = E.pl.steps.length; dots.innerHTML = E.pl.steps.map((x, i) => '<i class="' + (i < E.si || (i === E.si && E.st.done) ? 'on' : i === E.si ? 'cur' : '') + '"></i>').join('');
        dots.setAttribute('aria-label', w('step', { a: Math.min(n, E.si + 1), b: n }));
        if (E.doneAll) return finishPanel();
        r.querySelector('.cg-say b').textContent = E.say(); r.querySelector('.cg-say small').textContent = E.sub();
        const b = r.querySelector('.cg-do'); b.textContent = E.btn(); b.disabled = E.btnOff(); b.classList.toggle('hold', E.holdKind()); void s;
    }
    function finishPanel() {
        const r = G.root, p = r.querySelector('.cg-panel'); if (p.classList.contains('fin')) return;
        p.classList.add('fin'); const sp = G.spec;
        p.innerHTML = '<div class="cg-fhead"><span class="cg-stars" aria-hidden="true">★★★</span><b>' + esc(w('perfect')) + '</b>' + (sp.verdict ? '<span class="cg-v cg-v-' + esc(sp.verdict.v) + '">' + esc(sp.verdict.t) + '</span>' : '') + '</div>' +
            (canFilm() ? '<div class="cg-film"><button type="button" class="cg-b cg-share" data-cg="share" disabled><span class="cg-spin" aria-hidden="true"></span><span class="cg-sl">' + esc(w('film')) + '</span></button><button type="button" class="cg-b cg-save" data-cg="save" hidden>' + esc(w('save')) + '</button></div><small class="cg-fsub">' + esc(w('vidSub')) + '</small>' : '') +
            '<div class="cg-row"><button type="button" class="cg-b" data-cg="again">' + esc(w('again')) + '</button><button type="button" class="cg-b cg-pri" data-cg="ate">' + esc(w('ate')) + '</button></div>' +
            (sp.missing ? '<button type="button" class="cg-mini" data-cg="miss">' + esc(w('miss')) + '</button>' : '');
        if (canFilm()) setTimeout(makeFilm, 400);
    }
    /* the clip: the whole cooking again, by itself, upright, recorded */
    function makeFilm() {
        if (!G || G.filming || G.clip) return; const me = G; me.filming = true;
        const cv = D.createElement('canvas'); cv.width = 720; cv.height = 1280; const g = cv.getContext('2d');
        const fk = SND.filmKit(), sfx = fk ? fk.kit : { play() { }, start() { }, level() { }, stop() { }, loopKind: () => '' };
        const F = new Engine({ spec: me.spec, plan: me.E.pl, film: true, sfx, rm: false, H: 640 }); F.drv = autoDriver(F);
        let stream; try { stream = cv.captureStream(30); if (fk && fk.stream) fk.stream.getAudioTracks().forEach(t => stream.addTrack(t)); } catch (e) { me.filming = false; return filmFail(); }
        const mime = pickMime(); let rec; try { rec = mime ? new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3500000 }) : new MediaRecorder(stream); } catch (e) { try { rec = new MediaRecorder(stream); } catch (x) { me.filming = false; return filmFail(); } }
        const chunks = []; rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        let endAt = 0, last = performance.now();
        rec.onstop = () => { me.filming = false; sfx.stop(); F.dead = true; if (G !== me) return; const blob = new Blob(chunks, { type: rec.mimeType || mime || 'video/webm' }); if (blob.size < 2000) return filmFail(); me.clip = { blob, mime: blob.type, url: URL.createObjectURL(blob) }; filmReady(); };
        F.onDone = () => { endAt = F.t + 2.6; };
        const tick = now => {
            if (G !== me || me.stopped) { try { rec.state !== 'inactive' && rec.stop(); } catch (e) { } return; }
            const dt = Math.min(.05, (now - last) / 1000); last = now; F.update(dt);
            g.setTransform(2, 0, 0, 2, 0, 0); F.draw(g, SW, 640); filmCaption(g, F, me.spec);
            if ((endAt && F.t >= endAt) || F.t > 45) { try { rec.stop(); } catch (e) { } return; }
            requestAnimationFrame(tick);
        };
        try { rec.start(250); } catch (e) { me.filming = false; return filmFail(); }
        requestAnimationFrame(tick);
    }
    function filmCaption(g, F, spec) {
        g.save(); g.setTransform(2, 0, 0, 2, 0, 0);
        const tg = g.createLinearGradient(0, 0, 0, 120); tg.addColorStop(0, 'rgba(0,0,0,.55)'); tg.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = tg; g.fillRect(0, 0, SW, 120);
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'top'; g.font = '800 25px -apple-system, "SF Pro Display", system-ui, sans-serif'; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 8;
        const lines = wrapT(g, spec.title, 320).slice(0, 2); lines.forEach((l, i) => g.fillText(l, SW / 2, 26 + i * 30));
        const s = F.step(); const cap = F.doneAll ? w('perfect') : s ? (F.sub() || F.btn().replace(/^\S+\s/, '')) : '';
        if (cap) { g.font = '700 17px -apple-system, system-ui, sans-serif'; const tw = g.measureText(cap).width + 32; g.shadowBlur = 0; g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, SW / 2 - tw / 2, 640 - 92, tw, 36, 18); g.fill(); g.fillStyle = '#fff'; g.fillText(cap, SW / 2, 640 - 83); }
        g.shadowBlur = 0; g.font = '700 12px -apple-system, system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,.75)'; g.textAlign = 'right'; g.fillText('LOWiSPIKE', SW - 14, 640 - 28);
        g.restore();
    }
    function wrapT(g, text, max) { const out = []; let cur = ''; for (const word2 of String(text || '').split(/\s+/)) { const t = cur ? cur + ' ' + word2 : word2; if (cur && g.measureText(t).width > max) { out.push(cur); cur = word2; } else cur = t; } if (cur) out.push(cur); return out; }
    function filmFail() { if (!G) return; const b = G.root.querySelector('.cg-share'); if (b) { b.hidden = true; } const s = G.root.querySelector('.cg-fsub'); if (s) s.textContent = w('fail'); }
    function filmReady() {
        const r = G.root, v = r.querySelector('.cg-vid'), b = r.querySelector('.cg-share'), sv = r.querySelector('.cg-save');
        v.src = G.clip.url; v.hidden = false; v.muted = true; try { v.play().catch(() => { }); } catch (e) { }
        r.querySelector('.cg-cv').classList.add('cg-under');
        if (b) { b.disabled = false; b.innerHTML = esc(w('share')); }
        if (sv) sv.hidden = false;
    }
    function fileName() { const d = new Date(), p = n => String(n).padStart(2, '0'), n = String(G.spec.title || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24); return 'lowispike-' + (n ? n + '-' : '') + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '.' + (/mp4/.test(G.clip.mime) ? 'mp4' : 'webm'); }
    async function share() {
        if (!G || !G.clip) return; let file = null; try { file = new File([G.clip.blob], fileName(), { type: G.clip.mime }); } catch (e) { }
        try { if (file && navigator.canShare && navigator.share && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: G.spec.title }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
        save();
    }
    function save() { if (!G || !G.clip) return; const a = D.createElement('a'); a.href = G.clip.url; a.download = fileName(); D.body.appendChild(a); a.click(); a.remove(); const s = G.root.querySelector('.cg-fsub'); if (s) s.textContent = w('saved'); }

    function loop(now) {
        if (!G || G.stopped) return; const me = G;
        const dt = Math.min(.05, (now - (me.last || now)) / 1000); me.last = now;
        me.E.update(dt);
        const cv = me.cv, g = me.g, r = cv.getBoundingClientRect(), dpr = Math.min(2, W.devicePixelRatio || 1);
        const cw = Math.max(1, Math.round(r.width * dpr)), ch = Math.max(1, Math.round(r.height * dpr));
        if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
        const k = cw / SW; g.setTransform(k, 0, 0, k, 0, 0); me.E.draw(g, SW, ch / k);
        if (me.sayT !== me.E.si + ':' + !!me.E.st.done + ':' + !!me.E.st.inside + ':' + !!me.E.oven.dinged) { me.sayT = me.E.si + ':' + !!me.E.st.done + ':' + !!me.E.st.inside + ':' + !!me.E.oven.dinged; panel(); }
        requestAnimationFrame(loop);
    }
    function bind(me) {
        const cv = me.cv, pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * SW, (e.clientY - r.top) / r.width * SW]; };
        cv.addEventListener('pointerdown', e => { if (G !== me) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (x) { } me.pid = e.pointerId; me.E.down(...pt(e)); });
        cv.addEventListener('pointermove', e => { if (G !== me || e.pointerId !== me.pid) return; e.preventDefault(); me.E.move(...pt(e)); });
        const up = e => { if (G !== me || e.pointerId !== me.pid) return; me.pid = null; me.E.up(...pt(e)); };
        cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
        const b = me.root.querySelector('.cg-do');
        b.addEventListener('pointerdown', () => { if (G === me) me.E.button('down'); });
        const bu = () => { if (G === me) me.E.button('up'); }; b.addEventListener('pointerup', bu); b.addEventListener('pointerleave', bu); b.addEventListener('pointercancel', bu);
        b.addEventListener('click', () => { if (G !== me) return; if (me.E.holdKind()) { /* a keyboard press or a short tap pours a good splash */ me.E.button('down'); setTimeout(() => G === me && me.E.button('up'), 700); } else me.E.button('click'); });
        me.root.addEventListener('click', e => {
            const t = e.target.closest && e.target.closest('[data-cg]'); if (!t || G !== me) return; const a = t.dataset.cg;
            if (a === 'share') share(); else if (a === 'save') save();
            else if (a === 'ate') { const h = me.hooks; stop(); if (h.ate) h.ate(); }
            else if (a === 'again') { const h = me.hooks; stop(); if (h.again) h.again(); }
            else if (a === 'miss') { if (me.hooks.missing) me.hooks.missing(); t.disabled = true; }
        });
    }
    /* mount(host, spec, hooks): start a recipe in host, or move the running one into a new host (the kitchen repaints) */
    function mount(host, spec, hooks) {
        if (!host) return false;
        if (G && G.spec && spec && G.spec.id === spec.id && !G.stopped) { host.appendChild(G.root); G.hooks = hooks || G.hooks; return true; }
        stop();
        const pl = plan(spec);
        const tmp = D.createElement('div'); tmp.innerHTML = html(spec); const rootEl = tmp.firstChild; host.appendChild(rootEl);
        const cv = rootEl.querySelector('.cg-cv');
        const me = { spec, hooks: hooks || {}, root: rootEl, cv, g: cv.getContext('2d'), stopped: false };
        me.E = new Engine({ spec, plan: pl, sfx: SND.speakers, rm: reduced() });
        me.E.onStep = () => { if (G === me) { me.sayT = ''; } };
        me.E.onDone = () => { if (G === me) { me.sayT = ''; } };
        /* the mix colour: what the fruit gives the yogurt */
        const fr = (spec.ings || []).filter(g2 => COL[g2.k] && g2.act !== 'add' && g2.k !== 'eggs').map(g2 => COL[g2.k][0]);
        if (fr.length) me.E.mixCol = fr[0]; me.E.pl = pl;
        G = me; bind(me); panel();
        SND.ctx();
        requestAnimationFrame(loop);
        return true;
    }
    function stop() { if (!G) return; const me = G; me.stopped = true; G = null; try { me.E.dead = true; me.E.sfx.stop(); } catch (e) { } if (me.clip) setTimeout(() => { try { URL.revokeObjectURL(me.clip.url); } catch (e) { } }, 60000); }
    try { D.addEventListener('visibilitychange', () => { if (D.hidden && G) { try { G.E.sfx.stop(); } catch (e) { } } else if (G && G.E.heatOn && !G.E.dead && G.E.step() && G.E.step().t !== 'plate') { try { G.E.sfx.start(G.E.pl.vessel === 'pot' ? 'bubble' : 'sizzle'); } catch (e) { } } }); } catch (e) { }
    W.LowiCookGame = Object.assign({ mount, stop, running: () => !!G, canFilm, _engine: () => G && G.E, _Engine: Engine, _auto: autoDriver }, core);
})(typeof window !== 'undefined' ? window : null);

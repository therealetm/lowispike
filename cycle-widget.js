/* LOWiSPIKE Cycle room (cycle-widget.js). First built 20 Dec 2026 as a widget card; 24 Dec 2026 it became a ROOM of the rooms
   interface. The owner: "Same with the cycle tracker ... It's all very broken." / "If a little sister tracks the cycle, it all works
   perfectly." / "An 80-year-old person would know how to use it, and an 8-year-old."
   One clear room for a girl of 11 to a woman of 50, everything in words, in the rooms' one look (cycle-room.css):
   - Not tracking yet: one friendly question with what she gets, "Yes, track it" / "Not for me" (hides the page; it says where to turn
     it back on: Settings).
   - First set-up: "When did your last period start?" with a simple calendar, or "I don't know" / "I have not had a period yet"
     (then the room waits with one button for the first day). Nothing else is asked.
   - Tracking: today at a glance (the day of her cycle, the phase in plain words with one line that explains it, when the next period
     is expected, as an estimate), ONE big button that is always the right next thing ("My period started today" / "My period
     ended", each with an undo), "How do you feel today?" (one tap, saved, shown again, a second tap takes it back), what to eat
     today (the app's own recipes with their photos; a tap opens the recipe, one Back returns), and her calendar right on the page:
     tap a day to mark or unmark it as a period day. Cycle settings (usual length, hide the page, delete everything) are one
     labelled button away, inside the room; "Delete my cycle data" asks once, really deletes (LowiCycle.delAll) and says so.
   - A period she started stays a period until she says it ended (cycle-food-core.js openPeriod, at most 7 days).
   Who: everyone with a profile except people who chose "man" (DECISIONS 9 Dec 2026); "Not for me" hides it (S.health.cyc.na).
   Data: only S.health.cyc through window.LowiCycle (index.html), private on the phone (cloud backup strips health). No new store, no
   server, no XP of its own (LowiCycle.markStart keeps its existing rules). Two small fields were added to S.health.cyc: later (1 = "I
   don't know", 2 = "not had one yet") and nothing else; old data reads as before. Qualitative only: no numbers about blood sugar,
   no fertility, ovulation, hormone or birth-control claims, no diagnosis; one gentle doctor line.
   EN / DE / ES. API window.LowiCycleWidget = { html(), mount(host), render(ctx), canShow(), paint(), act(a, v), setHidden(bool),
   isHidden(), back(), view() } */
(function (root) {
    'use strict';
    const W = root, D = W.document;
    const F = () => W.LowiCycleFood || (typeof require === 'function' ? require('./cycle-food-core.js') : null);
    const STR = {
        en: { title: 'Cycle', P: { period: 'Period', after: 'After your period', middle: 'Middle of your cycle', before: 'Before your period' },
            PX: { period: 'These are the days you bleed.', after: 'The bleeding is over. The next period is still far away.', middle: 'About halfway between two periods.', before: 'Your next period is getting closer.' },
            day: 'Day {d} of your cycle', dayW: 'Day', dayOf: 'Day 1 is the first day of your period. A cycle is about {n} days for you.',
            next: 'Next period: around {a} to {b}.', nextIn: 'That is in about {n} days.', nextSoon: 'That is about now.', est: 'This is an estimate.', irr: 'Your cycles are not all the same length, so the guess is wider.', savedP: 'Saved. Your period started on {d}.',
            late: 'Your period is {n} days later than expected. That can happen.', late1: 'Your period is 1 day later than expected. That can happen.',
            off: 'Do you want to track your period?', get1: 'See which day you are on and when the next period may come.', get2: 'Get ideas for what to eat on each kind of day.', get3: 'Everything stays on this phone. Nobody else sees it.',
            yes: 'Yes, track it', no: 'Not for me', noS: '“Not for me” hides this page. You can turn it back on in Settings.',
            askT: 'When did your last period start?', askS: 'Tap the day. A guess is fine, you can change it later.', askSave: 'Save: it started on {d}', askPick: 'Tap a day in the calendar first.',
            dunno: 'I don’t know', never: 'I have not had a period yet',
            waitT: 'No date yet. That is fine.', wait1: 'On the first day of your next period, tap the button.', wait2: 'When your first period comes, tap the button on its first day.', remember: 'I know the day now',
            started: 'My period started today', ended: 'My period ended', undoStart: 'That was a mistake: it did not start today', still: 'Not ended yet',
            savedS: 'Saved. Today is day 1.', savedE: 'Saved. Your period is over. If it ended earlier, unmark those days in the calendar.', savedU: 'Okay, you are still on your period.', savedR: 'Okay. Your period goes on: today is day {d}.', hidden: 'The Cycle page is hidden. You can turn it back on in Settings > My cycle.', savedX: 'Okay, taken back.',
            feelQ: 'How do you feel today?', feelS: 'Tap what fits. Tap again to take it back.', feelOk: 'Saved for today.', F: { cramps: 'Cramps', bloat: 'Bloated', crave: 'Cravings', low: 'Low mood', tired: 'Tired', good: 'Good' },
            eat: 'Good to eat today', open: 'Open the recipe: {n}', swap: 'Something sweet instead', swapL: 'Instead of {x}: {n}', recipe: 'Open recipe',
            calT: 'Your calendar', calS: 'Tap a day to mark it as a period day. Tap it again to unmark it.', earlier: 'Earlier', later: 'Later',
            lgP: 'Period day', lgN: 'Next period, estimated', lgT: 'Today', marked: '{d} is now a period day.', unmarked: '{d} is no longer a period day.',
            dP: 'period day', dN: 'next period expected around here', dT: 'today', dF: 'not here yet',
            set: 'Cycle settings', back: 'Back', setT: 'Cycle settings', lenQ: 'How long is your cycle?', lenS: 'Count from the first day of one period to the first day of the next.',
            lenV: '{n} days', lenAuto: 'Worked out from your dates. Change it only if you know your number.', lenSet: 'You set this yourself.', shorter: '1 day shorter', longer: '1 day longer', lenReset: 'Let the app work it out',
            hide: 'Hide the Cycle page', hideS: 'What you saved stays on this phone. You can turn the page back on in Settings.',
            sync: 'A copy of your cycle is saved in your account, because you switched that on earlier.', syncOff: 'Delete the copy, keep it on this phone only', syncDone: 'The copy is being deleted. Your cycle now stays on this phone only.',
            del: 'Delete my cycle data', delS: 'Removes every period day, feeling and setting.', delT: 'Delete everything about your cycle?', delX: 'Your period days, how you felt and your settings are removed from this phone. This cannot be undone.',
            delYes: 'Yes, delete everything', delNo: 'No, keep it', delDone: 'Deleted. Nothing about your cycle is saved any more.',
            doc: 'Very painful or very heavy periods? A doctor can help.',
            note: 'An estimate from your own dates. Not medical advice, not birth control.', priv: 'Saved on this phone only.', comp: 'your companion' },
        de: { title: 'Zyklus', P: { period: 'Periode', after: 'Nach der Periode', middle: 'Zyklusmitte', before: 'Vor der Periode' },
            PX: { period: 'Das sind die Tage, an denen du blutest.', after: 'Die Blutung ist vorbei. Die nächste Periode ist noch weit weg.', middle: 'Ungefähr die Mitte zwischen zwei Perioden.', before: 'Deine nächste Periode kommt näher.' },
            day: 'Tag {d} deines Zyklus', dayW: 'Tag', dayOf: 'Tag 1 ist der erste Tag deiner Periode. Ein Zyklus dauert bei dir etwa {n} Tage.',
            next: 'Nächste Periode: ungefähr {a} bis {b}.', nextIn: 'Das ist in etwa {n} Tagen.', nextSoon: 'Das ist ungefähr jetzt.', est: 'Das ist eine Schätzung.', irr: 'Deine Zyklen sind nicht alle gleich lang, deshalb ist die Schätzung breiter.', savedP: 'Gespeichert. Deine Periode hat am {d} angefangen.',
            late: 'Deine Periode ist {n} Tage später als erwartet. Das kann vorkommen.', late1: 'Deine Periode ist 1 Tag später als erwartet. Das kann vorkommen.',
            off: 'Möchtest du deine Periode verfolgen?', get1: 'Sieh, an welchem Tag du bist und wann die nächste Periode kommen kann.', get2: 'Bekomm Ideen, was du an welchem Tag essen kannst.', get3: 'Alles bleibt auf diesem Handy. Niemand sonst sieht es.',
            yes: 'Ja, verfolgen', no: 'Nichts für mich', noS: '„Nichts für mich“ blendet diese Seite aus. In den Einstellungen kannst du sie wieder einschalten.',
            askT: 'Wann hat deine letzte Periode angefangen?', askS: 'Tipp auf den Tag. Schätzen ist okay, du kannst es später ändern.', askSave: 'Speichern: Start am {d}', askPick: 'Tipp zuerst auf einen Tag im Kalender.',
            dunno: 'Ich weiß es nicht', never: 'Ich hatte noch keine Periode',
            waitT: 'Noch kein Datum. Das ist okay.', wait1: 'Tipp am ersten Tag deiner nächsten Periode auf den Knopf.', wait2: 'Wenn deine erste Periode kommt, tipp an ihrem ersten Tag auf den Knopf.', remember: 'Ich weiß den Tag jetzt',
            started: 'Meine Periode hat heute angefangen', ended: 'Meine Periode ist vorbei', undoStart: 'Das war ein Versehen: Sie hat heute nicht angefangen', still: 'Noch nicht vorbei',
            savedS: 'Gespeichert. Heute ist Tag 1.', savedE: 'Gespeichert. Deine Periode ist vorbei. War sie früher zu Ende, nimm die Tage im Kalender wieder heraus.', savedU: 'Okay, du hast noch deine Periode.', savedR: 'Okay. Deine Periode geht weiter: Heute ist Tag {d}.', hidden: 'Die Zyklus-Seite ist ausgeblendet. Du kannst sie unter Einstellungen > Mein Zyklus wieder einschalten.', savedX: 'Okay, zurückgenommen.',
            feelQ: 'Wie fühlst du dich heute?', feelS: 'Tipp an, was passt. Noch mal tippen nimmt es zurück.', feelOk: 'Für heute gespeichert.', F: { cramps: 'Krämpfe', bloat: 'Aufgebläht', crave: 'Heißhunger', low: 'Traurig', tired: 'Müde', good: 'Gut' },
            eat: 'Heute gut zu essen', open: 'Rezept öffnen: {n}', swap: 'Stattdessen etwas Süßes', swapL: 'Statt {x}: {n}', recipe: 'Rezept öffnen',
            calT: 'Dein Kalender', calS: 'Tipp auf einen Tag, um ihn als Periodentag einzutragen. Noch mal tippen nimmt ihn heraus.', earlier: 'Früher', later: 'Später',
            lgP: 'Periodentag', lgN: 'Nächste Periode, geschätzt', lgT: 'Heute', marked: '{d} ist jetzt ein Periodentag.', unmarked: '{d} ist kein Periodentag mehr.',
            dP: 'Periodentag', dN: 'nächste Periode ungefähr hier erwartet', dT: 'heute', dF: 'noch nicht da',
            set: 'Zyklus-Einstellungen', back: 'Zurück', setT: 'Zyklus-Einstellungen', lenQ: 'Wie lang ist dein Zyklus?', lenS: 'Zähl vom ersten Tag einer Periode bis zum ersten Tag der nächsten.',
            lenV: '{n} Tage', lenAuto: 'Aus deinen Daten berechnet. Ändere es nur, wenn du deine Zahl kennst.', lenSet: 'Das hast du selbst eingestellt.', shorter: '1 Tag kürzer', longer: '1 Tag länger', lenReset: 'Die App soll es berechnen',
            hide: 'Zyklus-Seite ausblenden', hideS: 'Was du gespeichert hast, bleibt auf diesem Handy. In den Einstellungen kannst du die Seite wieder einschalten.',
            sync: 'Eine Kopie deines Zyklus liegt in deinem Konto, weil du das früher eingeschaltet hast.', syncOff: 'Kopie löschen, nur auf diesem Handy behalten', syncDone: 'Die Kopie wird gelöscht. Dein Zyklus bleibt jetzt nur auf diesem Handy.',
            del: 'Meine Zyklusdaten löschen', delS: 'Entfernt jeden Periodentag, jedes Gefühl und jede Einstellung.', delT: 'Alles über deinen Zyklus löschen?', delX: 'Deine Periodentage, wie du dich gefühlt hast und deine Einstellungen werden von diesem Handy entfernt. Das lässt sich nicht rückgängig machen.',
            delYes: 'Ja, alles löschen', delNo: 'Nein, behalten', delDone: 'Gelöscht. Über deinen Zyklus ist nichts mehr gespeichert.',
            doc: 'Sehr starke Schmerzen oder sehr starke Blutung? Eine Ärztin oder ein Arzt kann helfen.',
            note: 'Eine Schätzung aus deinen eigenen Daten. Keine medizinische Beratung, keine Verhütung.', priv: 'Nur auf diesem Handy gespeichert.', comp: 'dein Begleiter' },
        es: { title: 'Ciclo', P: { period: 'Regla', after: 'Después de la regla', middle: 'Mitad del ciclo', before: 'Antes de la regla' },
            PX: { period: 'Son los días en que sangras.', after: 'El sangrado ha terminado. La próxima regla aún queda lejos.', middle: 'Más o menos a mitad de camino entre dos reglas.', before: 'Tu próxima regla se acerca.' },
            day: 'Día {d} de tu ciclo', dayW: 'Día', dayOf: 'El día 1 es el primer día de tu regla. Tu ciclo dura unos {n} días.',
            next: 'Próxima regla: hacia el {a} al {b}.', nextIn: 'Faltan unos {n} días.', nextSoon: 'Es más o menos ahora.', est: 'Es una estimación.', irr: 'Tus ciclos no duran todos lo mismo, por eso la estimación es más amplia.', savedP: 'Guardado. Tu regla empezó el {d}.',
            late: 'Tu regla va {n} días más tarde de lo esperado. Puede pasar.', late1: 'Tu regla va 1 día más tarde de lo esperado. Puede pasar.',
            off: '¿Quieres seguir tu regla?', get1: 'Mira en qué día estás y cuándo puede venir la próxima regla.', get2: 'Recibe ideas de qué comer cada tipo de día.', get3: 'Todo se queda en este móvil. Nadie más lo ve.',
            yes: 'Sí, seguirla', no: 'No es para mí', noS: '«No es para mí» oculta esta página. Puedes volver a activarla en Ajustes.',
            askT: '¿Cuándo empezó tu última regla?', askS: 'Toca el día. Vale una idea aproximada, puedes cambiarlo después.', askSave: 'Guardar: empezó el {d}', askPick: 'Toca primero un día en el calendario.',
            dunno: 'No lo sé', never: 'Aún no he tenido la regla',
            waitT: 'Aún sin fecha. No pasa nada.', wait1: 'El primer día de tu próxima regla, toca el botón.', wait2: 'Cuando llegue tu primera regla, toca el botón el primer día.', remember: 'Ya sé el día',
            started: 'Hoy me ha venido la regla', ended: 'Se me ha ido la regla', undoStart: 'Fue un error: no me ha venido hoy', still: 'Aún no ha terminado',
            savedS: 'Guardado. Hoy es el día 1.', savedE: 'Guardado. Tu regla ha terminado. Si terminó antes, quita esos días en el calendario.', savedU: 'Vale, sigues con la regla.', savedR: 'Vale. Tu regla sigue: hoy es el día {d}.', hidden: 'La página Ciclo está oculta. Puedes volver a activarla en Ajustes > Mi ciclo.', savedX: 'Vale, deshecho.',
            feelQ: '¿Cómo te sientes hoy?', feelS: 'Toca lo que encaje. Toca otra vez para quitarlo.', feelOk: 'Guardado para hoy.', F: { cramps: 'Calambres', bloat: 'Hinchada', crave: 'Antojos', low: 'Desanimada', tired: 'Cansada', good: 'Bien' },
            eat: 'Bueno para comer hoy', open: 'Abrir la receta: {n}', swap: 'Algo dulce en su lugar', swapL: 'En vez de {x}: {n}', recipe: 'Abrir receta',
            calT: 'Tu calendario', calS: 'Toca un día para marcarlo como día de regla. Toca otra vez para quitarlo.', earlier: 'Antes', later: 'Después',
            lgP: 'Día de regla', lgN: 'Próxima regla, estimada', lgT: 'Hoy', marked: 'El {d} es ahora un día de regla.', unmarked: 'El {d} ya no es un día de regla.',
            dP: 'día de regla', dN: 'próxima regla esperada por aquí', dT: 'hoy', dF: 'aún no ha llegado',
            set: 'Ajustes del ciclo', back: 'Atrás', setT: 'Ajustes del ciclo', lenQ: '¿Cuánto dura tu ciclo?', lenS: 'Cuenta desde el primer día de una regla hasta el primer día de la siguiente.',
            lenV: '{n} días', lenAuto: 'Calculado con tus fechas. Cámbialo solo si sabes tu número.', lenSet: 'Lo has puesto tú.', shorter: '1 día menos', longer: '1 día más', lenReset: 'Que lo calcule la app',
            hide: 'Ocultar la página Ciclo', hideS: 'Lo que guardaste se queda en este móvil. Puedes volver a activar la página en Ajustes.',
            sync: 'Hay una copia de tu ciclo en tu cuenta, porque lo activaste antes.', syncOff: 'Borrar la copia, dejarlo solo en este móvil', syncDone: 'La copia se está borrando. Tu ciclo se queda ahora solo en este móvil.',
            del: 'Borrar mis datos del ciclo', delS: 'Quita cada día de regla, cada sensación y cada ajuste.', delT: '¿Borrar todo sobre tu ciclo?', delX: 'Tus días de regla, cómo te sentiste y tus ajustes se quitan de este móvil. No se puede deshacer.',
            delYes: 'Sí, borrar todo', delNo: 'No, conservarlo', delDone: 'Borrado. Ya no hay nada guardado sobre tu ciclo.',
            doc: '¿Dolor muy fuerte o regla muy abundante? Un médico puede ayudarte.',
            note: 'Una estimación con tus propias fechas. No es consejo médico ni anticonceptivo.', priv: 'Guardado solo en este móvil.', comp: 'tu compañero' }
    };
    /* line icons, 24 grid, 2 px stroke, currentColor: no emoji in the room's chrome */
    const SV = p => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>';
    const IC = {
        cramps: SV('<path d="M13 2.5 5.5 13.5H11l-1 8 7.5-11H12z"/>'),
        bloat: SV('<circle cx="12" cy="10" r="6.5"/><path d="M12 16.5v1.2M12 17.7c-1.6 1 .8 2.4-.8 3.8"/>'),
        crave: SV('<circle cx="12" cy="12" r="8.5"/><circle cx="9" cy="9.5" r="1"/><circle cx="14.5" cy="8.5" r="1"/><circle cx="15" cy="14" r="1"/><circle cx="9.5" cy="15" r="1"/>'),
        low: SV('<path d="M7 15a4 4 0 0 1 .6-7.9A5 5 0 0 1 17.2 8a3.5 3.5 0 0 1-.2 7z"/><path d="M8.5 18.5 8 20M12.2 18.5l-.5 1.5M16 18.5l-.5 1.5"/>'),
        tired: SV('<path d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.3 6.3 0 0 0 9.7 9.7z"/>'),
        good: SV('<circle cx="12" cy="12" r="8.5"/><path d="M8.5 14a4.2 4.2 0 0 0 7 0"/><path d="M9 9.5v.5M15 9.5v.5"/>'),
        check: SV('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
        back: SV('<path d="M14.5 5.5 8 12l6.5 6.5"/>'),
        gear: SV('<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>'),
        lock: SV('<rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>'),
        cal: SV('<rect x="4" y="5.5" width="16" height="14.5" rx="2"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>'),
        food: SV('<path d="M6 3v7a2 2 0 0 0 4 0V3M8 3v18M16.5 3c-2 1.5-2.5 4-2.5 7h3v11"/>'),
        go: SV('<path d="M9.5 5.5 16 12l-6.5 6.5"/>'),
        undo: SV('<path d="M8.5 5 4 9.5 8.5 14"/><path d="M4 9.5h10a5.5 5.5 0 0 1 0 11h-3.5"/>')
    };
    /* the feeling chips write the existing check-in keys through cycle-care-core.js applyFeel */
    const CARE_ID = { cramps: 'cramps', bloat: 'bloat', crave: 'crave', low: 'low', tired: 'tired', good: 'good' };
    const LI = { en: 0, de: 1, es: 2 }, LOC = { en: 'en-GB', de: 'de-DE', es: 'es-ES' };

    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fill = (s, o) => { s = String(s); Object.keys(o || {}).forEach(k => { s = s.split('{' + k + '}').join(o[k]); }); return s.replace(/\.\./g, '.'); };
    function lang() {
        try { const l = String((W.LowiLang && W.LowiLang.get && W.LowiLang.get()) || (W.localStorage && W.localStorage.getItem('lowispike.lang')) || (D && D.documentElement.lang) || 'en').slice(0, 2).toLowerCase(); return STR[l] ? l : 'en'; } catch (e) { return 'en'; }
    }
    const dOf = k => { const p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); };
    function nice(k, lg, long) {
        if (!k) return '';
        try { return dOf(k).toLocaleDateString(LOC[lg] || LOC.en, { day: 'numeric', month: long ? 'long' : 'short' }).replace(/\.$/, ''); } catch (e) { return k; }
    }
    const monthName = (y, mo, lg) => { try { return new Date(y, mo, 1, 12).toLocaleDateString(LOC[lg] || LOC.en, { month: 'long', year: 'numeric' }); } catch (e) { return y + '-' + (mo + 1); } };
    const wdShort = (i, lg) => { try { return new Date(2024, 0, 1 + i, 12).toLocaleDateString(LOC[lg] || LOC.en, { weekday: 'short' }).replace('.', ''); } catch (e) { return ''; } };   /* 1 Jan 2024 was a Monday */
    const state = () => { try { return W.LowiR2 && W.LowiR2.S ? W.LowiR2.S() : null; } catch (e) { return null; } };
    const Cy = () => W.LowiCycle || null;
    const img = id => { try { return (W.LowiSpiritHost && W.LowiSpiritHost.recipeImage && W.LowiSpiritHost.recipeImage(id)) || ''; } catch (e) { return ''; } };

    /* what the room remembers while it is open (never saved): which page of the room, the calendar's month, the day picked in set-up */
    const ui = { view: 'main', y: 0, mo: -1, pick: '' };
    let say = null, note = '', noteT = 0, sayT = 0, toTop = false;

    /* ---------- drawing (render is pure: tests call it with a made-up ctx) ---------- */
    function ring(m, ph, has) {
        const X = F(), size = 120, r = 51, cx = size / 2, C2 = 2 * Math.PI * r;
        const len = Math.max(21, Math.min(45, (m && m.len) || 28));
        /* the four parts of a cycle as quiet arcs; the part she is in now is the bright one */
        const arcs = X.arcs(m || {}).map(a => {
            const frac = Math.max(0, a[2] - a[1]) / len, off = a[1] / len, on = has && a[0] === ph;
            return '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" fill="none" stroke="' + (on ? '#5eead4' : 'rgba(255,255,255,.22)') + '" stroke-width="' + (on ? 10 : 6) +
                '" stroke-dasharray="' + Math.max(0, frac * C2 - 3).toFixed(1) + ' ' + C2.toFixed(1) + '" stroke-dashoffset="' + (-off * C2).toFixed(1) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>';
        }).join('');
        let dot = '';
        if (has && m.day) { const a = ((Math.min(m.day, len) - .5) / len) * 2 * Math.PI - Math.PI / 2; dot = '<circle cx="' + (cx + r * Math.cos(a)).toFixed(1) + '" cy="' + (cx + r * Math.sin(a)).toFixed(1) + '" r="7" fill="#fff" stroke="#06262b" stroke-width="3"/>'; }
        return '<svg class="cyw-svg" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true" focusable="false">' + arcs + dot + '</svg>';
    }
    function foodBtn(f, T, lg, ctx, cls, label) {
        const X = F(), it = X.FOODS[f.k], n = it.n[LI[lg]], src = ctx.img ? ctx.img(f.id) : '';
        return '<button type="button" class="cyw-food' + (cls ? ' ' + cls : '') + '" data-cyw="food" data-id="' + esc(f.id) + '" aria-label="' + esc(fill(T.open, { n })) + '">' +
            (src ? '<img src="' + esc(src) + '" alt="" decoding="async" loading="lazy">' : '<span class="cyw-noimg" aria-hidden="true">' + IC.food + '</span>') +
            '<span class="cyw-ft"><b>' + esc(label || n) + '</b><small>' + esc(label ? T.recipe : it.t[LI[lg]] + ' · ' + T.recipe) + '</small></span><span class="cyw-go" aria-hidden="true">' + IC.go + '</span></button>';
    }
    const btn = (cls, act, label, extra, ico) => '<button type="button" class="cyw-b ' + cls + '" data-cyw="' + act + '"' + (extra || '') + '>' + (ico || '') + '<span>' + esc(label) + '</span></button>';
    /* a month of the calendar. mode 'pick': set-up, one day is chosen. mode 'edit': tap marks or unmarks a period day */
    function calendar(ctx, T, lg, mode) {
        const X = F(), today = ctx.today, u = ctx.ui || {}, base = (mode === 'pick' && u.pick) || today;
        const y = u.mo >= 0 ? u.y : +base.slice(0, 4), mo = u.mo >= 0 ? u.mo : +base.slice(5, 7) - 1, g = X.monthGrid(y, mo);
        const m = ctx.m, days = ctx.days || {}, has = !!(m && m.has && m.day);
        /* forward as far as the month that holds the expected next period, so the estimate can be seen */
        const lastK = mode === 'edit' && has && m.to && m.to > today ? m.to : today;
        const isNow = g.y === +lastK.slice(0, 4) && g.mo === +lastK.slice(5, 7) - 1;
        const minY = +today.slice(0, 4) - 2;
        let cells = '';
        for (let i = 0; i < g.lead; i++) cells += '<span class="cyw-dx" aria-hidden="true"></span>';
        g.keys.forEach(k => {
            const n = +k.slice(8), fut = k > today, isT = k === today;
            const per = mode === 'edit' && X.isPeriodDay(days, k, has ? m : null, today), exp = mode === 'edit' && has && !per && fut && m.from && k >= m.from && k <= m.to;
            const picked = mode === 'pick' && u.pick === k;
            const sr = nice(k, lg, true) + (isT ? ', ' + T.dT : '') + (per ? ', ' + T.dP : '') + (exp ? ', ' + T.dN : '') + (fut && !exp ? ', ' + T.dF : '');
            cells += '<button type="button" class="cyw-d' + (per ? ' per' : '') + (exp ? ' exp' : '') + (isT ? ' today' : '') + (picked ? ' pick' : '') + '" data-cyw="' + (mode === 'pick' ? 'pick' : 'day') + '" data-k="' + k + '"' +
                (fut ? ' disabled' : '') + ' aria-pressed="' + !!(per || picked) + '" aria-label="' + esc(sr) + '"><span aria-hidden="true">' + n + '</span></button>';
        });
        const wd = []; for (let i = 0; i < 7; i++) wd.push('<span>' + esc(wdShort(i, lg)) + '</span>');
        return '<div class="cyw-cal" data-mode="' + mode + '"><div class="cyw-calnav">' +
            btn('cyw-bs cyw-nav', 'month', T.earlier, ' data-v="-1"' + (g.y <= minY && g.mo === 0 ? ' disabled' : ''), IC.back) +
            '<b class="cyw-mon" aria-live="polite">' + esc(monthName(g.y, g.mo, lg)) + '</b>' +
            '<button type="button" class="cyw-b cyw-bs cyw-nav" data-cyw="month" data-v="1"' + (isNow ? ' disabled' : '') + '><span>' + esc(T.later) + '</span>' + IC.go + '</button></div>' +
            '<div class="cyw-wd" aria-hidden="true">' + wd.join('') + '</div><div class="cyw-grid">' + cells + '</div>' +
            (mode === 'edit' ? '<ul class="cyw-legend"><li><i class="per"></i>' + esc(T.lgP) + '</li><li><i class="exp"></i>' + esc(T.lgN) + '</li><li><i class="today"></i>' + esc(T.lgT) + '</li></ul>' : '') + '</div>';
    }
    const status = ctx => '<p class="cyw-status' + (ctx.note ? ' on' : '') + '" role="status">' + (ctx.note ? IC.check + '<span>' + esc(ctx.note) + '</span>' : '') + '</p>';
    const fine = T => '<p class="cyw-fine">' + IC.lock + '<span>' + esc(T.priv) + ' ' + esc(T.note) + '</span></p>';
    function feelHTML(ctx, T, on) {
        const X = F();
        return '<section class="cyw-sec cyw-feel"><h3 class="cyw-h" id="cywF">' + esc(T.feelQ) + '</h3><p class="cyw-s">' + esc(T.feelS) + '</p><div class="cyw-feels" role="group" aria-labelledby="cywF">' + X.FEELS.map(f => {
            const o = on.indexOf(f) >= 0;
            return '<button type="button" class="cyw-chip' + (o ? ' on' : '') + '" data-cyw="feel" data-v="' + f + '" aria-pressed="' + o + '">' + (o ? IC.check : IC[f]) + '<span>' + esc(T.F[f]) + '</span></button>';
        }).join('') + '</div>' +
            (ctx.say && ctx.say.t ? '<div class="cyw-say" role="status">' + (ctx.portrait ? ctx.portrait() : '') + '<p>' + esc(ctx.say.t) + '</p></div>' : '') +
            (on.indexOf('cramps') >= 0 ? '<p class="cyw-doc">' + esc(T.doc) + '</p>' : '') + '</section>';
    }
    function eatHTML(ctx, T, lg, ph, on) {
        const X = F(), i = LI[lg], p = X.pick(ph, on, ctx.today);
        const swap = p.swap ? (() => { const it = X.FOODS[p.swap.k]; return '<div class="cyw-swap"><h3 class="cyw-h">' + esc(T.swap) + '</h3><div class="cyw-foods one">' + foodBtn(p.swap, T, lg, ctx, 'cyw-wide', fill(T.swapL, { x: it.instead[i], n: it.n[i] })) + '</div></div>'; })() : '';
        return '<section class="cyw-sec cyw-eat"><h3 class="cyw-h">' + esc(T.eat) + '</h3><p class="cyw-s cyw-why">' + esc(p.why[i]) + '</p><div class="cyw-foods">' + p.foods.map(f => foodBtn(f, T, lg, ctx)).join('') + '</div>' + swap + '</section>';
    }
    /* ctx: { st, on, m, days, today, lang, img(id), say: {feel, t} | null, note, portrait(), c: {len, later, sync}, ui: {view, y, mo, pick} } */
    function render(ctx) {
        const X = F(); if (!X || !X.canShow(ctx.st)) return '';
        const lg = STR[ctx.lang] ? ctx.lang : 'en', T = STR[lg], u = ctx.ui || {}, c = ctx.c || {};
        const open = (view, ph) => '<section class="cyr cyw" data-w3="cycle" data-cyr data-noi18n data-view="' + view + '"' + (ph ? ' data-cyw-ph="' + ph + '"' : '') + ' aria-label="' + esc(T.title) + '">';
        /* 1. not tracking yet: one question, what she gets, two answers */
        if (!ctx.on) {
            return open('off') + '<div class="cyw-card cyw-ask"><h2 class="cyw-t">' + esc(T.off) + '</h2><ul class="cyw-gets">' +
                [T.get1, T.get2, T.get3].map((t, k) => '<li>' + [IC.cal, IC.food, IC.lock][k] + '<span>' + esc(t) + '</span></li>').join('') + '</ul>' +
                '<div class="cyw-two">' + btn('cyw-bp', 'on', T.yes) + btn('cyw-bs', 'no', T.no) + '</div><p class="cyw-s">' + esc(T.noS) + '</p></div>' + status(ctx) + fine(T) + '</section>';
        }
        const m = ctx.m, days = ctx.days || {}, today = ctx.today, has = !!(m && m.has && m.day), ph = X.phaseOf(m, days, today);
        /* 2. the room's own settings page and the delete question */
        if (u.view === 'del') {
            return open('del') + '<div class="cyw-card cyw-ask"><h2 class="cyw-t">' + esc(T.delT) + '</h2><p class="cyw-p">' + esc(T.delX) + '</p>' +
                '<div class="cyw-two">' + btn('cyw-bw', 'delyes', T.delYes) + btn('cyw-bs', 'back', T.delNo) + '</div></div></section>';
        }
        if (u.view === 'settings') {
            const len = c.len || (m && m.len) || 28;
            return open('settings') + '<div class="cyw-top">' + btn('cyw-bs cyw-back', 'back', T.back, '', IC.back) + '<h2 class="cyw-t">' + esc(T.setT) + '</h2></div>' + status(ctx) +
                '<div class="cyw-card"><h3 class="cyw-h" id="cywL">' + esc(T.lenQ) + '</h3><p class="cyw-s">' + esc(T.lenS) + '</p>' +
                '<div class="cyw-len" role="group" aria-labelledby="cywL">' + btn('cyw-bs', 'len', T.shorter, ' data-v="-1"' + (len <= 21 ? ' disabled' : '')) + '<output class="cyw-lenv" aria-live="polite">' + esc(fill(T.lenV, { n: len })) + '</output>' + btn('cyw-bs', 'len', T.longer, ' data-v="1"' + (len >= 45 ? ' disabled' : '')) + '</div>' +
                '<p class="cyw-s">' + esc(c.len ? T.lenSet : T.lenAuto) + '</p>' + (c.len ? btn('cyw-bs cyw-wideb', 'lenauto', T.lenReset) : '') + '</div>' +
                (c.sync ? '<div class="cyw-card"><p class="cyw-p">' + esc(T.sync) + '</p>' + btn('cyw-bs cyw-wideb', 'syncoff', T.syncOff) + '</div>' : '') +
                '<div class="cyw-card">' + btn('cyw-bs cyw-wideb', 'hide', T.hide) + '<p class="cyw-s">' + esc(T.hideS) + '</p></div>' +
                '<div class="cyw-card">' + btn('cyw-bw cyw-wideb', 'del', T.del) + '<p class="cyw-s">' + esc(T.delS) + '</p></div>' + fine(T) + '</section>';
        }
        const setBtn = '<div class="cyw-foot">' + btn('cyw-bs cyw-wideb', 'set', T.set, '', IC.gear) + fine(T) + '</div>';
        /* 3. first set-up: one question a 12-year-old can finish */
        if (!has && !c.later) {
            return open('setup') + '<div class="cyw-card cyw-ask"><h2 class="cyw-t">' + esc(T.askT) + '</h2><p class="cyw-s">' + esc(T.askS) + '</p>' + calendar(ctx, T, lg, 'pick') +
                (u.pick ? '<div class="cyw-savebar">' + btn('cyw-bp cyw-wideb', 'savepick', fill(T.askSave, { d: nice(u.pick, lg, true) })) + '</div>' : '<p class="cyw-s cyw-hint">' + esc(T.askPick) + '</p>') +
                '<div class="cyw-two">' + btn('cyw-bs', 'later', T.dunno, ' data-v="1"') + btn('cyw-bs', 'later', T.never, ' data-v="2"') + '</div></div>' + status(ctx) + setBtn + '</section>';
        }
        /* 4. tracking: today at a glance, the one big button, feelings, food, the calendar */
        const day = days[today] || {}, on = X.feelsOn(day);
        let glance, main, undo = '';
        if (!has) {
            glance = '<div class="cyw-card cyw-glance"><div class="cyw-ring">' + ring(null, '', false) + '<span class="cyw-c"><b>–</b></span></div>' +
                '<div class="cyw-tx"><h2 class="cyw-ph">' + esc(T.waitT) + '</h2><p class="cyw-px">' + esc(c.later === 2 ? T.wait2 : T.wait1) + '</p></div></div>';
            main = btn('cyw-bp cyw-main', 'start', T.started);
            undo = btn('cyw-bs cyw-wideb', 'remember', T.remember);
        } else {
            const isK = k => typeof k === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(k);
            /* 24 Dec 2026: late is counted from the expected day itself (index.html lateBy says 1 ON the expected day, one too many),
               and only said once the whole estimated window is over: inside it the room says "about now" */
            const lateN = isK(m.next) ? Math.max(0, X.daysBetween(m.next, today)) : (m.lateBy || 0);
            const late = lateN > 0 && !(isK(m.to) && today <= m.to) ? (lateN === 1 ? T.late1 : fill(T.late, { n: lateN })) : '';
            const nxt = late || (fill(T.next, { a: nice(m.from, lg), b: nice(m.to, lg) }) + ' ' + (m.toNext > 2 ? fill(T.nextIn, { n: m.toNext }) : T.nextSoon) + ' ' + T.est + (m.irregular ? ' ' + T.irr : ''));
            glance = '<div class="cyw-card cyw-glance"><div class="cyw-ring" role="img" aria-label="' + esc(fill(T.day, { d: m.day })) + '">' + ring(m, ph, true) + '<span class="cyw-c" aria-hidden="true"><small>' + esc(T.dayW) + '</small><b>' + esc(m.day) + '</b></span></div>' +
                '<div class="cyw-tx"><h2 class="cyw-ph">' + esc(T.P[ph] || '') + '</h2><p class="cyw-px">' + esc(T.PX[ph] || '') + '</p></div>' +
                '<p class="cyw-next">' + esc(nxt) + '</p><p class="cyw-s cyw-dayof">' + esc(fill(T.dayOf, { n: m.len })) + '</p></div>';
            /* 25 Dec 2026: the button and its undo come from the same rule as the card (cycle-food-core.js buttonsOf) */
            const bt = X.buttonsOf(m, days, today, c.later);
            main = bt.main === 'end' ? btn('cyw-bp cyw-main', 'end', T.ended) : btn('cyw-bp cyw-main', 'start', T.started);
            if (bt.undo === 'unstart') undo = btn('cyw-bs cyw-wideb', 'unstart', T.undoStart, '', IC.undo);
            else if (bt.undo === 'still') undo = btn('cyw-bs cyw-wideb', 'still', T.still, '', IC.undo);
        }
        return open('main', ph) + '<div class="cyw-cols"><div class="cyw-col">' + glance + '<div class="cyw-acts">' + main + undo + status(ctx) + '</div>' + feelHTML(ctx, T, on) + '</div>' +
            '<div class="cyw-col"><section class="cyw-sec cyw-calsec"><h3 class="cyw-h">' + esc(T.calT) + '</h3><p class="cyw-s">' + esc(T.calS) + '</p>' + calendar(ctx, T, lg, 'edit') + '</section></div></div>' +
            eatHTML(ctx, T, lg, ph, on) + setBtn + '</section>';
    }

    /* ---------- live ---------- */
    function ctxNow() {
        const X = F(), c = (() => { try { return Cy() && Cy().data ? Cy().data() : null; } catch (e) { return null; } })();
        const on = (() => { try { return !!(Cy() && Cy().enabled && Cy().enabled()); } catch (e) { return false; } })();
        const m = on ? (() => { try { return Cy().model(); } catch (e) { return null; } })() : null;
        return { st: state(), on, m, days: (c && c.days) || {}, today: X.dayKey(), lang: lang(), img, say: say && say.until > Date.now() ? say : null, note: noteT > Date.now() ? note : '',
            c: { len: (c && +c.len) || 0, later: (c && +c.later) || 0, sync: !!(c && c.sync) }, ui,
            portrait: () => { try { return W.LowiPortrait && W.LowiPortrait.own ? W.LowiPortrait.own('w3cyc', { size: 40, cls: 'cyw-me' }) : ''; } catch (e) { return ''; } } };
    }
    function html() { try { return render(ctxNow()); } catch (e) { try { console.error(e); } catch (x) { } return ''; } }
    function canShow() { const X = F(); return !!(X && X.canShow(state())); }
    const roots = () => (D ? Array.prototype.slice.call(D.querySelectorAll('[data-cyr]')) : []);
    /* the frame gives a box; the room fills it. Calling it again repaints in place. */
    let box = null;
    function mount(host) {
        if (!host || !D) return false;
        box = host;
        const h = html(); host.innerHTML = h;
        return !!h;
    }
    /* repaint the room in place (the scroll stays), and keep the keyboard focus on the same button */
    function paint() {
        if (!D) return;
        const list = roots(); if (!list.length) { if (box && box.isConnected && canShow()) mount(box); return; }
        list.forEach(sec => {
            lift(sec);
            const a = D.activeElement, keep = a && sec.contains(a) ? [a.getAttribute('data-cyw') || '', a.getAttribute('data-v') || a.getAttribute('data-k') || ''] : null;
            const h = html(), par = sec.parentNode;
            if (!h) { sec.remove(); return; }
            sec.outerHTML = h;
            if (keep && par) { const q = '[data-cyr] [data-cyw="' + keep[0] + '"]', b = (keep[1] && (par.querySelector(q + '[data-v="' + keep[1] + '"]') || par.querySelector(q + '[data-k="' + keep[1] + '"]'))) || par.querySelector(q) || par.querySelector('[data-cyr] .cyw-main') || par.querySelector('[data-cyr] .cyw-b'); try { if (b) b.focus({ preventScroll: true }); } catch (e) { } }
        });
    }
    function tell(t) { note = t; noteT = Date.now() + 6000; clearTimeout(tell.h); tell.h = setTimeout(paint, 6100); }
    function go(view) { ui.view = view; note = ''; noteT = 0; paint(); try { const r = roots()[0], sc = r && (r.closest('.w3-room') || r.parentNode); if (sc) sc.scrollTop = 0; const f = r && (r.querySelector('.cyw-back') || r.querySelector('.cyw-t')); if (f && f.focus) f.focus({ preventScroll: true }); } catch (e) { } }
    /* Back inside the room is ONE step: delete question -> settings -> the room. false when the room has nothing of its own open. */
    function back() { if (ui.view === 'del') { go('settings'); return true; } if (ui.view === 'settings') { go('main'); return true; } return false; }
    function setHidden(v) {
        const C = Cy(), c = C && C.data ? C.data() : null; if (!c) return false;
        if (v) { c.na = 1; if (C.setShow) C.setShow(false); else C.save(); } else { delete c.na; C.save(); }
        ui.view = 'main'; paint(); announce(); if (v) hiddenNote(); return true;
    }
    /* 25 Dec 2026: after "Hide the Cycle page" / "Not for me" the frame goes to Today; Today says in one line where the page went
       and where it comes back (before, the jump came without a word). Only a sentence is passed on, never anything she saved. */
    function hiddenNote() {
        const t = STR[lang()].hidden, go = () => { try { const M = W.LowiMyStats; return !!(M && M.note && M.state && M.state().mounted && M.note(t)); } catch (e) { return false; } };
        if (!go()) [120, 500, 1200].forEach(ms => setTimeout(() => { if (!hiddenNote.ok) hiddenNote.ok = go(); }, ms));
        else hiddenNote.ok = true;
        setTimeout(() => { hiddenNote.ok = false; }, 1500);
    }
    const isHidden = () => { const st = state(), c = st && st.health && st.health.cyc; return !!(c && c.na); };
    /* the frame shows or hides the Cycle tab when this changes */
    function announce() {
        try { W.dispatchEvent(new CustomEvent('lowi:cycle-room', { detail: { show: canShow() } })); } catch (e) { }
        try { const f = W.LowiWardV3; if (f && f.isOpen && f.isOpen() && f.paint) f.paint(); } catch (e) { }
    }
    /* Settings > My cycle (the frame's row, through LowiCycleWorld.open): the one place to turn the page back on after "Not for me".
       Hidden: the page comes back and asks its question again. Not hidden: the room's own settings. True when the room took it. */
    function fromSettings() {
        const f = W.LowiWardV3; if (!f || !f.isOpen || !f.isOpen() || typeof f.focus !== 'function') return false;
        if (isHidden()) setHidden(false);
        if (!canShow()) return false;
        const c = ctxNow(); ui.view = c && c.on && (c.m && c.m.has || (c.c && c.c.later)) ? 'settings' : '';
        try { f.focus('cycle'); } catch (e) { return false; }
        paint(); return true;
    }
    function act(a, v) {
        const X = F(), C = Cy(); if (!X || !C) return false;
        const c = C.data ? C.data() : null, lg = lang(), T = STR[lg], today = X.dayKey();
        const m = (() => { try { return C.model(); } catch (e) { return null; } })();
        switch (a) {
            case 'on': if (c) delete c.na; if (C.setShow) C.setShow(true); break;
            case 'no': if (c) c.na = 1; if (C.setShow) C.setShow(false); paint(); announce(); hiddenNote(); return true;
            case 'pick': if (!/^\d{4}-\d\d-\d\d$/.test(v) || v > today) return false; ui.pick = ui.pick === v ? '' : v; break;
            case 'month': {
                const b = ui.mo >= 0 ? [ui.y, ui.mo] : [+(ui.pick || today).slice(0, 4), +(ui.pick || today).slice(5, 7) - 1], g = X.monthGrid(b[0], b[1] + (+v < 0 ? -1 : 1));
                const lastK = m && m.has && m.to && m.to > today && !ui.pick && c && !(!m.day) ? m.to : today;
                if (g.keys[0] > lastK || g.y < +today.slice(0, 4) - 2) return false;
                ui.y = g.y; ui.mo = g.mo; break;
            }
            case 'savepick': if (!ui.pick || !C.markStart || C.markStart(ui.pick, false) === false) return false; tell(fill(T.savedP, { d: nice(ui.pick, lg, true) })); ui.pick = ''; ui.mo = -1; toTop = true; break;
            case 'later': if (!c) return false; c.later = v === '2' ? 2 : 1; C.save(); ui.pick = ''; ui.mo = -1; note = ''; break;
            case 'remember': if (!c) return false; delete c.later; C.save(); note = ''; break;
            case 'start': {
                /* 25 Dec 2026: a period that ended in the last few days is the same period going on, anything else is a real day 1
                   (cycle-food-core.js startToday). The note says the day the card will show, read back from what was saved. */
                if (!c || !C.markStart) return false;
                const plan = X.startToday(c.days, today, m);
                c.days = plan.days;
                if (plan.kind === 'new') { if (C.markStart(today, false) === false) return false; }
                delete c.later; C.save();
                const d = X.dayOf(c.days, today).day;
                tell(d === 1 ? T.savedS : fill(T.savedR, { d })); break;
            }
            case 'unstart': if (!c || !m || m.last !== today) return false; c.days = X.editDay(c.days, today, today, m); C.save(); tell(T.savedX); break;
            case 'end': if (!c || !m || !m.last) return false; c.days = X.markEnd(c.days, m.last, today, false); C.save(); tell(T.savedE); break;
            case 'still': if (!c) return false; c.days = X.markEnd(c.days, m && m.last, today, true); C.save(); tell(T.savedU); break;
            case 'day': {
                if (!c || !/^\d{4}-\d\d-\d\d$/.test(v) || v > today) return false;
                const was = X.isPeriodDay(c.days, v, m && m.has ? m : null, today);
                c.days = X.editDay(c.days, v, today, m && m.has ? m : null); if (!was) delete c.later; C.save();
                tell(fill(was ? T.unmarked : T.marked, { d: nice(v, lg, true) })); break;
            }
            case 'feel': {
                const K = W.LowiCycleCare; if (!c || !K || !CARE_ID[v]) return false;
                c.days = c.days || {}; const was = X.feelsOn(c.days[today]).indexOf(v) >= 0;
                const d = K.applyFeel(c.days[today], CARE_ID[v]);
                if (Object.keys(d).length) c.days[today] = d; else delete c.days[today];
                C.save();
                /* her companion's one line, only right after she turned a feeling on */
                const line = !was && X.sayFor(v);
                if (line) { say = { feel: v, t: line[LI[lang()]], until: Date.now() + 7000 }; clearTimeout(sayT); sayT = setTimeout(paint, 7100); }
                else say = null;
                break;
            }
            case 'food': {
                if (!W.LowiP2 || !W.LowiP2.open) return false;
                let ok = false; try { ok = W.LowiP2.open(v) !== false; } catch (e) { ok = false; }
                if (ok) watch();
                return ok;
            }
            case 'set': go('settings'); return true;
            case 'back': return back();
            case 'len': { if (!c) return false; const cur = c.len || (m && m.len) || 28; c.len = Math.max(21, Math.min(45, cur + (+v < 0 ? -1 : 1))); C.save(); break; }
            case 'lenauto': if (!c) return false; c.len = 0; C.save(); break;
            case 'syncoff': { if (!C.syncOff) return false; try { C.syncOff(); } catch (e) { } tell(T.syncDone); break; }
            case 'hide': return setHidden(true);
            case 'del': go('del'); return true;
            case 'delyes': {
                const done = () => { ui.view = 'main'; ui.pick = ''; ui.mo = -1; say = null; tell(T.delDone); paint(); try { if (W.LowiSpirit && W.LowiSpirit.refresh) W.LowiSpirit.refresh(); } catch (e) { } };
                try { const r = C.delAll && C.delAll(); if (r && r.then) r.then(done, done); else done(); } catch (e) { done(); }
                return true;
            }
            default: return false;
        }
        try { if (W.navigator && W.navigator.vibrate) W.navigator.vibrate(8); } catch (e) { }
        try { if (W.LowiCycleDoor && W.LowiCycleDoor.paint) W.LowiCycleDoor.paint(); } catch (e) { }
        try { if (W.LowiSpirit && W.LowiSpirit.refresh) W.LowiSpirit.refresh(); } catch (e) { }
        paint();
        /* 25 Dec 2026: after the set-up is saved the room starts at its top again, where the day and the big button are (on a small
           phone she had scrolled down to the calendar and the new page opened in the middle) */
        if (toTop) { toTop = false; try { const r = roots()[0], sc = r && r.closest('.w3-body'); if (sc) sc.scrollTop = 0; } catch (e) { } }
        return true;
    }

    /* The page a tap here opened (a recipe) sits over the room. Back (Escape, the phone's Back) is ONE step: it closes that page and
       the room stays (the frame's own Escape would act as well). Read first (window, capture). The room's own pages (settings, the
       delete question) are one step each in the same way. */
    let mine = null, mineIv = 0;
    /* an older frame placed a page opened by a tap right under the block that was tapped (a .w3-popwrap inside this room). Redrawing
       the room would throw that page away, so its wrap moves to right after the room first */
    function lift(sec) {
        sec = sec || roots()[0]; if (!sec) return;
        const ws = sec.querySelectorAll('.w3-popwrap');
        for (let k = ws.length - 1; k >= 0; k--) sec.after(ws[k]);
    }
    function watch() {
        [0, 60, 250].forEach(ms => setTimeout(() => lift(), ms));
        const R2 = W.LowiR2; mine = R2 && R2.top ? R2.top() : null;
        clearInterval(mineIv);
        /* 25 Dec 2026: the recipe page opened from this room keeps the room's rule "nothing under 14 px" (cycle-room.css, only this
           page while it came from here; the recipe page itself is not restyled anywhere else) */
        try { if (mine) mine.classList.add('cyr-from'); } catch (e) { }
        if (!mine) return;
        mineIv = setInterval(() => { if (mine && mine.isConnected && !mine.classList.contains('off')) return; clearInterval(mineIv); mineIv = 0; mine = null; paint(); }, 400);
    }
    function onKey(e) {
        if (e.key !== 'Escape') return;
        const R2 = W.LowiR2;
        if (mine && mine.isConnected && !mine.classList.contains('off') && R2 && R2.top) {
            const top = R2.top(); if (!top || !(top === mine || mine.classList.contains('r2-parked'))) return;
            e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
            try { if (R2.pageBack) R2.pageBack(top); else R2.close(top); } catch (x) { }
            return;
        }
        /* the room's own settings or delete question: only while the room is really on screen and nothing lies over it */
        if (ui.view === 'main') return;
        if (!roots().some(r => r.getClientRects().length)) return;
        try { if (R2 && R2.top && R2.top()) return; } catch (x) { }
        e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation();
        back();
    }

    if (D && D.addEventListener) {
        D.addEventListener('click', e => {
            const b = e.target && e.target.closest ? e.target.closest('[data-cyr] [data-cyw]') : null;
            if (!b || b.disabled) return;
            act(b.getAttribute('data-cyw'), b.getAttribute('data-v') || b.getAttribute('data-id') || b.getAttribute('data-k') || '');
        });
        W.addEventListener('keydown', onKey, true);
        D.addEventListener('visibilitychange', () => { if (!D.hidden) paint(); });
        D.addEventListener('lowi:lang', () => paint());
    }
    const api = { html, mount, render, canShow, paint, act, setHidden, isHidden, back, fromSettings, view: () => ui.view, STR, _ctx: ctxNow, _ui: ui };
    if (typeof module === 'object' && module.exports) module.exports = api; else root.LowiCycleWidget = api;
})(typeof window !== 'undefined' ? window : globalThis);

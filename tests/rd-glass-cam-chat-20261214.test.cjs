/* 14 Dec 2026, LS-RD-GLASS (the owner's mockups: frosted teal glass with a soft glowing teal edge). The camera sheet with its result
   card (cam-sheet.css) and the chat answer panel above the Talk bar (redesign-p2.css) were the last two surfaces in the old flat black
   look. Each file now ends with one marked block that puts them in the widget room's teal glass. These tests pin that block:
   - every rule is scoped with html:not([data-tb-keep]), so Dark (true-black.js, on by default) skips it and the teal is not
     rewritten to grey at runtime (the trap of 13 Dec 2026: the teal "never showed");
   - it is a look change only: colours, glass, edges and glows, no size, layout, text or behaviour, and no animation;
   - the main parts are there (sheet, buttons, name editor, panel, source card, speaker) with the widget room's colours. */
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TB = require(path.join(ROOT, 'true-black-core.js'));
const CAM = rd('cam-sheet.css'), P2 = rd('redesign-p2.css'), P1 = rd('redesign-p1.css'), WARD = rd('redesign-ward.css');
const START = '===== 14 Dec 2026 LS-RD-GLASS', END = '/* ===== end LS-RD-GLASS ===== */';

function block(css, name) {
    const a = css.indexOf(START), b = css.indexOf(END);
    assert.ok(a > 0 && b > a, name + ' has one marked LS-RD-GLASS block');
    assert.strictEqual(css.indexOf(START, a + 1), -1, name + ': only one block');
    return css.slice(css.indexOf('*/', a) + 2, b);
}
/* flat rules only (the block has no @media): [{ sel, decls: [[prop, value]] }] */
function rules(src) {
    return src.replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(s => s.trim()).filter(Boolean).map(s => {
        const i = s.indexOf('{'); assert.ok(i > 0, 'a rule: ' + s.slice(0, 60));
        const decls = []; let buf = '', depth = 0;
        for (const ch of s.slice(i + 1) + ';') {
            if (ch === '(') depth++; else if (ch === ')') depth--;
            if (ch === ';' && depth === 0) { if (buf.trim()) { const k = buf.indexOf(':'); decls.push([buf.slice(0, k).trim(), buf.slice(k + 1).trim()]); } buf = ''; } else buf += ch;
        }
        return { sel: s.slice(0, i).trim(), decls };
    });
}
const camR = rules(block(CAM, 'cam-sheet.css')), p2R = rules(block(P2, 'redesign-p2.css'));
/* all rules with this exact selector, their declarations together */
const find = (rs, sel) => { const m = rs.filter(r => r.sel === sel); return m.length ? { sel, decls: [].concat(...m.map(r => r.decls)) } : null; };
const val = (r, p) => { const d = r && r.decls.find(x => x[0] === p); return d ? d[1] : null; };

test('LS-RD-GLASS: every new rule is scoped with html:not([data-tb-keep]), so Dark leaves the teal alone', () => {
    for (const [name, rs] of [['cam-sheet.css', camR], ['redesign-p2.css', p2R]]) {
        assert.ok(rs.length >= 12, name + ' has its glass rules');
        for (const r of rs) {
            for (const part of r.sel.split(',')) assert.match(part.trim(), /^html:not\(\[data-tb-keep\]\) /, name + ': ' + part.trim() + ' starts with html:not([data-tb-keep])');
            assert.strictEqual(TB.skipSelector(r.sel), true, name + ': true-black-core skipSelector leaves ' + r.sel + ' alone');
        }
    }
    /* without the scope, Dark would turn these teal colours grey (why the scope is needed) */
    assert.ok(TB.rewrite('#1A3D4A'), 'the button teal would go grey');
    assert.ok(TB.rewrite('rgba(23,80,90,.9)'), 'the sheet teal would go grey');
    assert.ok(TB.rewrite('rgba(10,40,52,.62)'), 'the panel teal would go grey');
});

test('LS-RD-GLASS: a look change only (colours, glass, edges, glows), no layout, size or animation', () => {
    const LOOK = new Set(['background', 'background-color', 'border-color', 'border-top-color', 'box-shadow', 'color', 'filter', '-webkit-backdrop-filter', 'backdrop-filter', '--au-focus']);
    for (const [name, rs] of [['cam-sheet.css', camR], ['redesign-p2.css', p2R]]) {
        for (const r of rs) for (const [p, v] of r.decls) {
            assert.ok(LOOK.has(p), name + ': ' + r.sel + ' sets only look properties, not ' + p);
            assert.doesNotMatch(v, /!important/, name + ': no !important needed (' + r.sel + ')');
        }
        const src = name === 'cam-sheet.css' ? block(CAM, name) : block(P2, name);
        assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//g, ''), /animation|transition|@keyframes/, name + ': no new animation, the glow never moves');
        /* the photo is never covered: nothing is laid over the thumbnail, the busy photo or a source card's picture */
        assert.doesNotMatch(src, /::?(before|after)|\bimg\b/, name + ': no overlay on a picture');
    }
});

test('LS-RD-GLASS: the camera sheet and its cards are teal glass with a glowing edge (the widget room colours)', () => {
    const sheet = find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-sheet');
    assert.ok(sheet, 'the sheet');
    assert.match(val(sheet, 'background'), /^linear-gradient\(160deg,rgba\(23,80,90,[.\d]+\),rgba\(11,42,54,[.\d]+\)\)$/, 'the window teal (#17505a -> #0b2a36), opaque enough to read over the world');
    assert.match(val(sheet, 'border-color'), /var\(--rd-glass-line/, 'the glass edge token');
    assert.match(val(sheet, 'box-shadow'), /rgba\(45,212,191,[.\d]+\)/, 'a soft teal glow on its edge');
    assert.match(val(sheet, 'backdrop-filter'), /blur\(26px\)/, 'still frosted');
    assert.match(val(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-b.pri'), 'background'), /linear-gradient\(180deg,#5eead4,#22b8a6\)/, 'Log it / Update / Retake / Try again: the teal primary');
    assert.strictEqual(val(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-b'), 'background'), '#1A3D4A', 'Share, the round buttons, Cancel: the widget room button');
    assert.strictEqual(val(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-pen'), 'background'), '#1A3D4A', 'the pencil');
    assert.strictEqual(val(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-q'), 'color'), '#6FE2D2', '"What is it really?" in the accent');
    assert.match(val(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-in:focus'), 'box-shadow'), /rgba\(94,234,212/, 'the name field glows teal while typing');
    assert.strictEqual(val(find(camR, 'html:not([data-tb-keep]) #cshWrap'), '--au-focus'), '#6FE2D2', 'the keyboard focus ring is teal, not blue');
    assert.ok(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-modes button[aria-selected="true"]'), 'the chosen mode (UPLOAD / PHOTO / BARCODE)');
    assert.ok(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-view:not([data-m="live"]) .csh-frame i'), 'the scan corners in teal; the barcode window keeps its white corners');
    assert.ok(find(camR, 'html:not([data-tb-keep]) #cshWrap .csh-thumb,html:not([data-tb-keep]) #cshWrap .csh-big'), 'the photo gets a teal rim (a shadow outside it, never over it)');
    /* the verdict and the notes keep their meaning colours (green / amber / red are not restyled) */
    assert.ok(!camR.some(r => /csh-pill\.v-|csh-note/.test(r.sel)), 'verdict pill and notes keep their colours');
    /* the base rules the other tests pin are untouched */
    assert.match(CAM, /\.csh-sheet\{position:absolute;left:0;right:0;bottom:0;height:60vh;height:60dvh/);
    assert.match(CAM, /\.csh-b\{flex:1;min-height:46px;border-radius:16px;border:1px solid/);
});

test('LS-RD-GLASS: the chat answer panel is the Talk bar\'s glass, the speaker lights up teal while it reads', () => {
    const panel = find(p2R, 'html:not([data-tb-keep]) #rdPanel');
    assert.ok(panel);
    assert.match(val(panel, 'background'), /^linear-gradient\(160deg,rgba\(28,96,104,[.\d]+\),rgba\(10,40,52,[.\d]+\)\)$/, 'the widget room glass');
    assert.match(val(panel, 'border-color'), /var\(--rd-glass-line/);
    assert.match(val(panel, 'box-shadow'), /^var\(--rd-glow/, 'the bar\'s glow');
    assert.strictEqual(val(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-ac[data-rc="say"]'), 'background'), '#1A3D4A', 'the speaker');
    const on = find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-ac[data-rc="say"].on');
    assert.match(val(on, 'background'), /linear-gradient\(180deg,#5eead4,#22b8a6\)/, 'reading: lit teal');
    assert.ok(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-m.u:not(.v)'), 'the question bubble (a voice note stays a bare pill)');
    assert.ok(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-pill'), 'the voice pill');
    assert.ok(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-src'), 'the source card');
    assert.ok(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-think'), 'the thinking line');
    assert.ok(find(p2R, 'html:not([data-tb-keep]) #rdPanel .rd-pb'), 'the close button');
    /* the size of the one speaker (44 px, chat-one-speaker-20261214) is unchanged */
    assert.match(P2, /\.rd-ac\[data-rc="say"\]\{width:44px;height:44px/);
});

test('LS-RD-GLASS: the colours are the ones already used by the Talk bar and the widget room (none invented)', () => {
    assert.match(P1, /:root:not\(\[data-tb-keep\]\)\{--rd-glass:[^;]+;--rd-glass-line:[^;]+;--rd-glow:/, 'the glass tokens');
    /* 24 Dec 2026 (the rooms redesign): the Workout room's stage left redesign-ward.css (a workout takes the whole screen again and is
       dressed in workout-room.css, in the rooms' look: #5eead4 on navy to teal). With the stage went the only uses there of '#6FE2D2',
       '#5eead4,#22b8a6', '#17505a,#0b2a36' and 'rgba(28,96,104,.5),rgba(10,40,52,.62)'. What the rooms' frame still paints with is
       checked as before, and the full-screen pages use the one accent. */
    for (const c of ['#1A3D4A', 'rgba(111,226,210,.3)']) assert.ok(WARD.includes(c), 'the widget room uses ' + c);
    assert.ok(require('fs').readFileSync(require('path').join(__dirname, '..', 'workout-room.css'), 'utf8').includes('#5eead4'), 'the full-screen pages use the one accent');
});

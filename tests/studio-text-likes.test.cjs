'use strict';
/* 1 Dec 2026, night, Emmanuel: "so then I can just like stuff, and then it saves it ... I can look at the stuff that I actually liked,
   and saved ... just the text ... everyone who uses my app ... collective knowledge ... just me, the admin". ♥ on a text in Clip and
   Spoken (studio/accounts.js like): only the words are kept on the account, a like is a win for the text brain, unlike takes it out;
   each like and saved text is one row in studio_text_likes that only its owner and the app owner can read (RLS). */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const ACC = read('studio/accounts.js'), VM = read('studio/video-machine.js'), SP = read('studio/spoken.js'), IDX = read('studio/index.html');
const SQL = read('supabase/proposals/studio_text_likes_20261201.sql');

function load(acc) {
  const store = {'lowi.studio.accounts.v1': JSON.stringify({t: 1, cur: 'a1', list: [acc]})};
  const any = () => new Proxy(function () {}, {get: (_t, k) => k === Symbol.toPrimitive ? () => '' : any(), apply: () => any()});
  const toasts = [];
  const win = {
    STUDIO: {esc: s => String(s).replace(/</g, '&lt;').replace(/"/g, '&quot;'), $: () => null, L: 'en', t: k => k, sw: () => [], lists: () => [], render() {}, toast(m) { toasts.push(m); }},
    localStorage: {getItem: k => store[k] || null, setItem: (k, v) => { store[k] = v; }},
  };
  const ctx = {window: win, document: any(), localStorage: win.localStorage, setTimeout: () => 0, clearTimeout() {}, navigator: {}, location: {search: ''}, console};
  ctx.window.window = win; vm.createContext(ctx);
  try { vm.runInContext(ACC, ctx); } catch (e) { /* DOM wiring at the end needs a real page */ }
  assert.ok(win.StudioAcc, 'StudioAcc is defined');
  return {A: win.StudioAcc, doc: () => JSON.parse(store['lowi.studio.accounts.v1']).list[0], toasts};
}

test('a like keeps only the words, once, and feeds the taste; unlike takes it out of both', () => {
  const {A, doc} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'Who I am.'}], styleId: 's1'});
  assert.strictEqual(A.isLiked('Protein first.\nThen sleep.'), false);
  assert.strictEqual(A.like('Protein first.\nThen sleep.', 'spoken', 'food'), true);
  assert.strictEqual(A.isLiked('Protein  first. Then sleep.'), true, 'same words, other spacing: the same text');
  const d = doc();
  assert.strictEqual(d.liked.length, 1);
  assert.deepStrictEqual(Object.keys(d.liked[0]).sort(), ['p', 's', 't', 'ts'], 'text, Clip or Spoken, pocket, time: nothing else');
  assert.strictEqual(d.liked[0].s, 'spoken');
  assert.match(A.brief('food'), /my taste[^\n]*\n- Protein first\. Then sleep\.$/, 'a like goes back to the AI as taste');
  assert.strictEqual(A.like('Protein first. Then sleep.', 'spoken', 'food'), false, 'a second tap removes the like');
  assert.strictEqual(doc().liked.length, 0);
  assert.ok(!/Protein/.test(A.brief('food')), 'and it leaves the taste');
});

test('unlike never removes a text you saved; saved texts stay wins', () => {
  const {A, doc} = load({id: 'a1', inspo: [], styles: [{id: 's1', name: 'Me', text: 'x'}], styleId: 's1'});
  A.win('I saved this one', 'clip', '');
  A.like('Liked only', 'clip', '');
  A.like('Liked only', 'clip', '');
  const w = doc().wins.map(x => x.t);
  assert.deepStrictEqual(w, ['I saved this one']);
});

test('the heart and the list button render with the state and no media', () => {
  const {A} = load({id: 'a1', inspo: [], styles: [], styleId: ''});
  assert.match(A.likeBtn('data-vm', 'data-i="2"', 'hello'), /data-vm="like" data-i="2" aria-pressed="false"[^>]*>♡</);
  A.like('hello', 'clip', '');
  assert.match(A.likeBtn('data-sp', 'data-id="x"', 'hello'), /class="vm-lk on" data-sp="like" data-id="x" aria-pressed="true"[^>]*>♥</);
  assert.match(A.likesPill('data-vm'), /data-vm="liked"[^>]*>♥ 1</);
});

test('Clip and Spoken show the heart and the list; the server keeps text only and only the owner reads everyone', () => {
  /* changed 9 Dec 2026 (one profile, DECISIONS.md "9 Dec 2026: the Studio is one profile"): the heart sits on the part's page */ assert.match(VM, /lkB\('data-vm', 'data-i="' \+ cur \+ '"', c\.text\)/);
  assert.match(VM, /if \(k === 'like'\) \{[^\n]*StudioAcc\.like\(lc\.text, 'clip', lc\.pk\)/);
  assert.match(read('studio/accounts.js'), /\['mlib', '♥', t\('mTexts'\), t\('mTextsS'\)\]/, 'the list is ☰ > Your texts');
  assert.match(SP, /W\.StudioAcc\.likeBtn\('data-sp', 'data-id="' \+ esc\(x\.id\) \+ '"', x\.text\)/);
  assert.match(SP, /W\.StudioAcc\.like\(lx\.text, 'spoken', lx\.pk\)/);
  assert.match(SP, /data-sf="like"/); assert.match(SP, /W\.StudioAcc\.likesPill\('data-sp'\)/);
  /* changed 10 Dec 2026: accounts.js v=15 (an empty account opens on Clip; the empty Inspo grid says what Inspo is for) */
  /* changed 9 Dec 2026 (one text writer): v=17 */ assert.match(IDX, /accounts\.js\?v=17/); assert.match(IDX, /\.vm-tb \.vm-lk\{/);
  assert.match(ACC, /from\('studio_text_likes'\)\.upsert\(\{user_id: UID, kind: kind, src: [^}]*text: k\}, \{onConflict: 'user_id,kind,text_hash', ignoreDuplicates: true\}\)/);
  assert.ok(!/url|thumb|video|image/i.test((ACC.match(/upsert\(\{user_id: UID, kind[^}]*\}/) || [''])[0]), 'no media in the row');
  assert.match(SQL, /enable row level security/);
  assert.match(SQL, /revoke all on public\.studio_text_likes from anon, authenticated;/);
  assert.match(SQL, /for insert to authenticated\s+with check \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.match(SQL, /for delete to authenticated\s+using \(user_id = \(select auth\.uid\(\)\)\)/);
  assert.match(SQL, /for select to authenticated\s+using \(user_id = \(select auth\.uid\(\)\) or \(select public\.is_app_owner\(\)\)\)/);
  assert.ok(!/for update/i.test(SQL), 'no updates at all');
  assert.match(SQL, /unique \(user_id, kind, text_hash\)/);
  assert.ok(!/studio_text_likes/.test(VM + SP), 'the aggregate is never read by Clip or Spoken generation');
});

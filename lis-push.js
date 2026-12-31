/* ===== LOWiSPIKE phone notifications, four pillars (25 Oct 2026) =====
   Works with the N1 part 2 block in index.html (#n1pJs: permission, subscription, settings row) and the n1-push edge function.
   A  For You: a real food photo or recipe from the feed, at meal times
   B  Product: a community-rated product, at shopping times (never "go shopping now")
   C  Energy received: someone sent your companion energy, also while you were offline
   D  Your own companion, Tamagotchi style, on days you have not opened the app
   N  Nibblo's meals (25 Oct 2026): the bot's breakfast, lunch and dinner post, sent by the server (n1-push nibblo.ts).
      Since 28 Oct the post lives only in For You (Chat is for people only, chat-humans-core.js): a tap opened For You at that
      post. Since 11 Nov the ideas are not in For You any more: a tap shows that one idea as a card (nibblo-idea.js)
   I  Meal ideas from others (20 Dec 2026; the owner: "Fyp sends you notifications of what someone shared to give you ideas"): at most
      one a day, a good meal someone shared (people you follow or have in your tree first), around a meal, never at night, sent by the
      server (n1-push idea.ts). It is the day's one reminder. A tap opens that meal's page (LowiMeal) right here. It takes the place of
      the old "For You" switch in the list (a phone that had turned For You off starts with it off).
   This file adds: the switches (stored on the phone, sent with the subscription), the login token so the subscription
   belongs to your account (needed for C), the companion name, where a tapped push opens, a one-time ask that does not depend
   on the old Home hint bubble, and the hook for C: window.LisPush.energySent(toUid). */
(function(){
"use strict";
if (window.LisPush) return;
const D = document, KEY = "lowi.pushPillars", AKEY = "lowi.pushAsk";
const FN = "https://vnfwmifmsfecascwaody.supabase.co/functions/v1/n1-push";
const P = () => window.LowiN1P || null;
const LANG = () => { let l = "en"; try { l = (window.LowiLang && LowiLang.get && LowiLang.get()) || localStorage.getItem("lowispike.lang") || D.documentElement.lang || "en"; } catch(e){} l = String(l).slice(0, 2); return l === "de" || l === "es" ? l : "en"; };
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const js = k => { try { return (o => o && typeof o === "object" ? o : {})(JSON.parse(localStorage.getItem(k) || "{}")); } catch(e){ return {}; } };
const put = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); } catch(e){} return o; };

const W = {
  en: {d:"Your companion", dSub:"Only on days you haven't opened the app", c:"Energy", cSub:"When someone sends your companion energy, also when you're offline",
    n:"Nibblo's meals", nSub:"Nibblo's low-spike meal idea at breakfast, lunch and dinner",
    i:"Meal ideas from others", iSub:"At most one a day: a good meal someone shared. And our mini courses. Never at night", gone:"That meal isn't there any more",
    a:"For You", aSub:"A real food photo or recipe from the feed, around mealtimes", b:"Product", bSub:"A product the community rated, around shopping days",
    what:"What can reach you", ask:"Can I message you when the app is closed? Energy from friends, a recipe from For You, a good product find, and the odd note from me. Never in your quiet hours.",
    yes:"Yes, message me", no:"Not now", ok:"Deal. I'll be charming. Mostly."},
  de: {d:"Dein Begleiter", dSub:"Nur an Tagen, an denen du die App nicht ge\u00f6ffnet hast", c:"Energie", cSub:"Wenn jemand deinem Begleiter Energie schickt, auch wenn du offline bist",
    n:"Nibblos Mahlzeiten", nSub:"Nibblos Essensidee mit wenig Spike, zum Fr\u00fchst\u00fcck, Mittag- und Abendessen",
    i:"Essensideen von anderen", iSub:"H\u00f6chstens eine am Tag: ein gutes Essen, das jemand geteilt hat. Und unsere Mini-Kurse. Nie nachts", gone:"Dieses Essen gibt es nicht mehr",
    a:"For You", aSub:"Ein echtes Essensfoto oder Rezept aus dem Feed, um die Essenszeiten", b:"Produkt", bSub:"Ein Produkt, das die Community bewertet hat, rund um Einkaufstage",
    what:"Was dich erreichen darf", ask:"Darf ich dir schreiben, wenn die App zu ist? Energie von Freunden, ein Rezept aus For You, ein guter Produktfund und mal was von mir. Nie in deiner Ruhezeit.",
    yes:"Ja, schreib mir", no:"Nicht jetzt", ok:"Abgemacht. Ich bleib charmant. Meistens."},
  es: {d:"Tu compa\u00f1ero", dSub:"Solo los d\u00edas que no has abierto la app", c:"Energ\u00eda", cSub:"Cuando alguien manda energ\u00eda a tu compa\u00f1ero, tambi\u00e9n sin conexi\u00f3n",
    n:"Comidas de Nibblo", nSub:"La idea de comida de bajo pico de Nibblo en el desayuno, la comida y la cena",
    i:"Ideas de comida de otros", iSub:"Como mucho una al d\u00eda: una buena comida que alguien comparti\u00f3. Y nuestros minicursos. Nunca de noche", gone:"Esa comida ya no est\u00e1",
    a:"For You", aSub:"Una foto de comida o receta real del feed, cerca de las comidas", b:"Producto", bSub:"Un producto valorado por la comunidad, cerca de los d\u00edas de compra",
    what:"Qu\u00e9 te puede llegar", ask:"\u00bfTe puedo escribir con la app cerrada? Energ\u00eda de amigos, una receta de For You, un buen hallazgo de producto y alguna nota m\u00eda. Nunca en tus horas de silencio.",
    yes:"S\u00ed, escr\u00edbeme", no:"Ahora no", ok:"Trato hecho. Ser\u00e9 encantador. Casi siempre."}
};
const w = k => (W[LANG()] && W[LANG()][k]) || W.en[k] || k;

/* ---------- the switches (all on by default once phone notifications are on) ----------
   20 Dec 2026: "i" (meal ideas from others) is first and takes the list place of "a" (For You), which the server no longer sends
   (n1-push AUTO_OFF). "a" is still kept and sent, so nothing a person chose is lost; a phone that had turned "a" off starts with "i" off. */
const ORDER = ["i", "d", "c", "n", "a", "b"], SHOWN = ["i", "d", "c", "n", "b"];
function pillars(){ const s = js(KEY), o = {}; ORDER.forEach(k => { o[k] = s[k] !== false; }); if (s.i === undefined && s.a === false) o.i = false; return o; }
function setPillar(k, v){ if (ORDER.indexOf(k) < 0) return pillars(); const s = pillars(); s[k] = !!v; put(KEY, s); try { const p = P(); p && p.sync && p.sync(true); } catch(e){} return s; }
function pillarHTML(){ const p = pillars();
  return '<div class="lisp-pil" role="group" aria-label="' + esc(w("what")) + '"><div class="small muted lisp-what">' + esc(w("what")) + '</div>' +
    SHOWN.map(k => '<button type="button" class="lisp-sw' + (p[k] ? " on" : "") + '" data-lisp="' + k + '" role="switch" aria-checked="' + p[k] + '"><span class="lisp-t"><b>' + esc(w(k)) + '</b><span class="small muted">' + esc(w(k + "Sub")) + '</span></span><span class="lisp-k" aria-hidden="true"></span></button>').join("") + '</div>'; }
D.addEventListener("click", e => { const a = e.target && e.target.closest && e.target.closest("[data-lisp]"); if (!a) return;
  e.preventDefault(); e.stopPropagation(); const k = a.dataset.lisp, on = !a.classList.contains("on");
  try { window.LowiAudio && LowiAudio.play && LowiAudio.play("tap"); } catch(x){}
  setPillar(k, on); a.classList.toggle("on", on); a.setAttribute("aria-checked", String(on)); }, true);

/* ---------- what goes along with the subscription ---------- */
function cname(){ try { const B = window.LowiBirthCompanion; const n = B && B.displayName ? B.displayName() : ""; return String(n || "").slice(0, 24); } catch(e){ return ""; } }
function extra(){ const o = {pillars:pillars()}; const n = cname(); if (n) o.cn = n; return o; }
/* the login token of a real (not anonymous) account, or "" */
async function tok(){ try { const X = window.LOWI_CLOUD_X; if (!X || !X.client) return ""; const sb = await X.client(); const s = sb && (await sb.auth.getSession()).data.session;
  return s && s.user && !s.user.is_anonymous ? s.access_token : ""; } catch(e){ return ""; } }

/* ---------- C: energy received ----------
   Since the release (25 Oct 2026) the server does this by itself: every shot that lands is a row in public.energy_gifts, and
   a database trigger asks n1-push to push it right away. The app no longer sends anything, so a shot is never pushed twice.
   Kept as a harmless no-op for any code that still calls it. */
function energySent(){ return Promise.resolve({ok:true, why:"server"}); }
void FN;

/* ---------- where a tapped push opens ---------- */
function route(q){
  const tab = t => { try { if (typeof window.lowiOpen === "function") window.lowiOpen(t); else if (typeof window.goTab === "function") window.goTab(t); } catch(e){} };
  const seg = v => { try { if (typeof window.cmSeg === "function") window.cmSeg(v); } catch(e){} };
  if (q === "foryou") { tab("foryou"); setTimeout(() => seg("feed"), 350); return true; }
  if (q === "community") { tab("foryou"); setTimeout(() => seg("chat"), 350); return true; }
  if (q === "home") { tab("home"); return true; }
  /* Oct 28 2026 (slim structure, batch 11: a tapped notification opens its target): the product tip ("scan", a community product at
     shopping time) opened bare Home; it now opens Einkaufen, the same place the Einkaufen bubble opens (LowiSymHome.shop) */
  if (q === "scan" || /^scan:/.test(String(q))) { tab("home"); setTimeout(() => shop(0), 450); return true; }
  /* Oct 28 2026 (audit: a tapped chat notification opened Home): chat:<uid>[:<message id>] opens Community chat with that person
     (their message in its thread when there is one); a bare "chat" opens the chat */
  const ch = /^chat(?::([^:]*)(?::(.+))?)?$/.exec(String(q || ""));
  if (ch) { tab("foryou"); setTimeout(() => seg("chat"), 350); if (ch[1]) setTimeout(() => chatWith(ch[1], ch[2] || "", 0), 900); return true; }
  const nb = /^nb:(nb-\d{8}-[mne])$/.exec(String(q || ""));
  /* 11 Nov 2026 (Emmanuel): the bot's ideas left For You. A tapped Nibblo notification shows that one idea (nibblo-idea.js): cook it or close it. */
  if (nb) { setTimeout(() => nbShow(nb[1], 0), 600); return true; }
  /* 20 Dec 2026: a meal idea from someone else (n1-push idea.ts): that meal's page, over wherever the app is; Back closes it */
  const ml = /^meal:([A-Za-z0-9_-]{4,64})$/.exec(String(q || ""));
  if (ml) { mealShow(ml[1], 0); return true; }
  /* 30 Dec 2026: a new mini course (n1-push course.ts): For You, with that course open; Back is For You (course.js) */
  const cs = /^course:([0-9a-f-]{36})$/.exec(String(q || ""));
  if (cs) { setTimeout(() => { try { LowiCourse.show(cs[1]); } catch(e){ tab("foryou"); } }, 600); return true; }
  /* 31 Dec 2026: the same meal was posted twice (n1-push penalty.ts): the page with the photo and Remove photo (photo-penalty.js) */
  if (q === "penalty") { let k = 0; const at = () => { if (window.LowiPhotoPenalty) LowiPhotoPenalty.push(); else if (k++ < 40) setTimeout(at, 500); }; at(); return true; }
  return false; }
/* the meal page of one Community meal post, by its message id: from the chat already on the phone, else one row from the server
   (the same public post every member can read). Waits for the start gate and the tour, and for the sign-in. Gone: a short note and
   the Community feed instead. */
const busy = () => { const h = D.documentElement.classList; return h.contains("gate-up") || h.contains("gate-boot") || h.contains("g1-touring"); };
const toast = m => { try { const R2 = window.LowiR2; if (R2 && R2.toast) R2.toast(m); } catch(e){} };
function mealLocal(id, F, K, MDC){
  try { const H = window.LowiCommunityHost, m = H && H.messages && (H.messages() || []).find(x => String(x.id) === id); return m ? (F.meals([m], {meal:K.meal, clean:MDC && MDC.clean})[0] || null) : null; } catch(e){ return null; } }
/* -> the row, null (no such post), or undefined (no sign-in or no answer yet) */
async function mealRow(id){
  const X = window.LOWI_CLOUD_X; if (!X || !X.client) return undefined;
  const sb = await X.client(); if (!sb || !sb.from) return undefined;
  const r = await sb.from("messages").select("id,user_id,who,body,created_at,room,meal").eq("id", id).limit(1);
  if (!r || r.error) return undefined;
  return r.data && r.data[0] ? r.data[0] : null; }
function mealShow(id, n){
  const F = window.LowiFollowCore, K = window.LowiChatCore, M = window.LowiMeal;
  if ((busy() || !F || !K || !M || !M.open || !window.LOWI_CLOUD_X) && n < 40) { setTimeout(() => mealShow(id, n + 1), 500); return; }
  if (!F || !K || !M || !M.open) { route("foryou"); return; }
  const MDC = window.LowiMealDetailCore, here = mealLocal(id, F, K, MDC);
  (here ? Promise.resolve(null) : mealRow(id)).then(row => {
    if (!here && row === undefined && n < 40) { setTimeout(() => mealShow(id, n + 4), 2000); return; }   /* not signed in yet, or no network */
    const c = here || (row ? (F.meals([row], {meal:K.meal, clean:MDC && MDC.clean})[0] || null) : null);
    let hid = false; try { const C = window.LowiCommunity; hid = !!(c && C && C.blocked && C.blocked(c.uid)); } catch(e){}
    if (!c || hid) { toast(w("gone")); route("foryou"); return; }
    let face = ""; try { const C = window.LowiCommunity; face = C && C.face ? C.face(c.uid, "ip" + c.id.slice(-8)) : ""; } catch(e){}
    let me = ""; try { const X = window.LOWI_CLOUD_X; me = String((X && X.state && X.state().uid) || ""); } catch(e){}
    try { M.open({id:c.id, uid:c.uid, by:c.by, face, src:c.src, title:c.name, lvl:c.lvl, md:c.md || null, ts:c.ts, caption:c.caption || "", mine:c.uid === me, source:"idea"}, {}); } catch(e){ route("foryou"); }
  }, () => { if (n < 40) setTimeout(() => mealShow(id, n + 4), 2000); else route("foryou"); }); }
function shop(n){
  const H = window.LowiSymHome;
  if ((!H || typeof H.shop !== "function") && n < 10) { setTimeout(() => shop(n + 1), 400); return; }
  try { H && H.shop(); } catch(e){} }
function chatWith(uid, id, n){
  const C = window.LowiCommunity;
  if ((!C || typeof C.select !== "function") && n < 10) { setTimeout(() => chatWith(uid, id, n + 1), 400); return; }
  try { if (id && typeof C.openMessage === "function") C.openMessage(uid, id); else C.select(uid); } catch(e){} }
/* a Nibblo push: For You scrolled to that meal post (its For You id is "s" + the slot id, nibblo-core.js postId), then Nibblo's
   recipe if nibblo-core.js offers it (recipe task). Oct 28: For You, not Chat: bot posts no longer live in Chat. */
function nbShow(id, n){
  const I = window.LowiNibbloIdea;
  if ((!I || typeof I.open !== "function") && n < 12) { setTimeout(() => nbShow(id, n + 1), 400); return; }
  try { I && I.open(id); } catch(e){} }

/* ---------- the one-time ask (the old Home hint bubble that used to ask is gone) ----------
   Only on the second day of use or later, on Home, with nothing else open, when the phone can do it (on iPhone: from the
   Home Screen app) and the person has never answered the system question. "Not now" waits 7 days, at most twice. */
function days(){ const a = js(AKEY), d = new Date().toISOString().slice(0, 10); if (a.last !== d) { a.last = d; a.n = (a.n || 0) + 1; put(AKEY, a); } return a.n || 1; }
function askable(){ const p = P(); if (!p || !p.mode) return false;
  if (p.mode() !== "off" || !("Notification" in window) || Notification.permission !== "default") return false;
  const a = js(AKEY); if (a.done || (a.no || 0) >= 2 || (a.at && Date.now() - a.at < 7 * 864e5)) return false;
  if (days() < 2) return false;
  const home = D.getElementById("tab-home"); if (!home || !home.classList.contains("active")) return false;
  if (D.querySelector('[aria-modal="true"]:not([hidden]), .sheet.open, .tour-on, .lisp-card')) return false;
  return true; }
function ask(force){
  if (!force && !askable()) return false;
  const a = js(AKEY); a.at = Date.now(); put(AKEY, a);
  const c = D.createElement("div"); c.className = "lisp-card"; c.setAttribute("role", "dialog"); c.setAttribute("aria-label", w("yes"));
  c.innerHTML = '<p class="lisp-q"></p><div class="lisp-b"><button type="button" class="chip lisp-no"></button><button type="button" class="chip on lisp-yes"></button></div>';
  c.querySelector(".lisp-q").textContent = (cname() ? cname() + ": " : "") + w("ask");
  c.querySelector(".lisp-yes").textContent = w("yes"); c.querySelector(".lisp-no").textContent = w("no");
  /* BH-037 (Oct 26 2026, P-CLOSING-STILL-LIVE): the card fades for 260 ms after a choice and stayed clickable meanwhile, so a double
     tap on "Not now" counted two "not now"s (live: no=2), and two mean never ask again; a double tap on Yes asked the system twice.
     One choice per card now, and the real tap that makes it is marked spent (fresh-scrim.js) so the 2nd tap presses nothing under it. */
  let picked = false;
  const pick = e => { if (picked) return false; picked = true; try { const F = window.LowiFreshScrim; if (F && F.spent && e) F.spent(e); } catch (x) {} return true; };
  const close = () => { c.classList.add("out"); setTimeout(() => c.remove(), 260); };
  c.querySelector(".lisp-yes").addEventListener("click", e => { if (!pick(e)) return; const s = js(AKEY); s.done = 1; put(AKEY, s);
    const p = P(); (p && p.enable ? p.enable() : Promise.resolve("off")).then(m => { if (m === "on") { c.querySelector(".lisp-q").textContent = w("ok"); c.querySelector(".lisp-b").remove(); setTimeout(close, 2600); } else close(); }, close); });
  c.querySelector(".lisp-no").addEventListener("click", e => { if (!pick(e)) return; const s = js(AKEY); s.no = (s.no || 0) + 1; put(AKEY, s); close(); });
  D.body.appendChild(c); return true; }
function init(){ days(); setTimeout(() => { try { ask(false); } catch(e){} }, 25000); }
if (D.readyState === "loading") D.addEventListener("DOMContentLoaded", init); else setTimeout(init, 0);

window.LisPush = {pillars, setPillar, pillarHTML, extra, tok, energySent, route, ask, askable, w, mealShow};
})();

// share-in rules (pure: no network, no Deno). 20 Dec 2026. The client's copy of the link rule is share-in-core.js;
// tests/share-in-20261220.test.cjs keeps the two the same.
// The video hosts a shared link may point at: TikTok, YouTube, Instagram (each with its short-link host).
export const HOSTS: [string, RegExp][] = [
  ["tiktok", /^(?:[a-z0-9-]+\.)*tiktok\.com$/],
  ["youtube", /^(?:[a-z0-9-]+\.)*youtube\.com$|^youtu\.be$/],
  ["instagram", /^(?:[a-z0-9-]+\.)*instagram\.com$|^instagr\.am$/],
];
export const MAX_URL = 600;
export function platOf(u: unknown): string {
  let x: URL; try { x = new URL(String(u || "")); } catch (_e) { return ""; }
  if (!/^https?:$/.test(x.protocol) || x.username || x.password || x.port) return "";
  const h = x.hostname.toLowerCase();
  for (const [p, re] of HOSTS) if (re.test(h)) return p;
  return "";
}
// the first allowed video link in what the Shortcut or the share sheet sent (often with words around it), as https, or ""
export function pick(v: unknown): string {
  const m = String(v == null ? "" : v).slice(0, 4000).match(/https?:\/\/[^\s<>"'`]+/gi) || [];
  for (let s of m) {
    s = s.replace(/[),.;!?\]]+$/, "");
    if (s.length > MAX_URL || !platOf(s)) continue;
    try { const x = new URL(s); x.protocol = "https:"; x.hash = ""; return x.href; } catch (_e) { /* next */ }
  }
  return "";
}

// ---------- the personal share key: 32 random bytes; the server keeps only its SHA-256 ----------
export const KEY_RE = /^[A-Za-z0-9_-]{43}$/;
export const okKey = (k: unknown): k is string => typeof k === "string" && KEY_RE.test(k);
export function newKey(): string {
  const b = crypto.getRandomValues(new Uint8Array(32)); let s = "";
  for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
export async function hashKey(k: string): Promise<string> {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("lowi-share-in:" + k)));
  let h = ""; for (const x of d) h += (x < 16 ? "0" : "") + x.toString(16);
  return h;
}
// the same time for a right and a wrong value of the same length (no early exit)
export function safeEqual(a: string, b: string): boolean {
  const n = Math.max(a.length, b.length); let d = a.length ^ b.length;
  for (let i = 0; i < n; i++) d |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return d === 0;
}
// the owner's signed shortcut: only an iCloud shortcut link
export const okShortcut = (u: unknown): u is string => typeof u === "string" && /^https:\/\/www\.icloud\.com\/shortcuts\/[a-f0-9]{32}$/.test(u);

// ---------- the same check a normal For You post gets (lowi-ai "linkcheck": one prompt, two places; the test compares them) ----------
export const LINKCHECK = "LOWiSPIKE's For You page only shows links about insulin-friendly eating, low-carb / low-sugar food, recipes, food swaps, blood sugar friendly habits, movement or healthy lifestyle. Decide if this link fits. Be generous: food, cooking, fitness and wellbeing fit; clearly unrelated topics (politics, pranks, gaming, dating, music, ads for unrelated products) do not. When there is too little information, it fits.\n";
export const LANGS: Record<string, string> = { en: "English", de: "German", es: "Spanish" };
export const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").replace(/\s+/g, " ").trim().slice(0, n);
export function checkPrompt(title: unknown, url: unknown, lang: string): string {
  const info = "Title: " + clip(title, 300) + "\nCaption: " + "\nLink: " + clip(url, 300);
  return LINKCHECK + info + "\nReturn JSON {fits:boolean, why:string (one short sentence in " + (LANGS[lang] || LANGS.en) + ")}.";
}

// ---------- the row: the same shape the app writes for a link post (index.html publish()) ----------
export type Meta = { title?: string; author?: string; handle?: string; thumb?: string; vid?: string };
export function postId(now: number, rnd: number): string { return "t" + now.toString(36) + Math.floor(rnd * 60466176).toString(36).padStart(5, "0"); }
export function row(o: { id: string; uid: string; who: unknown; lv: unknown; url: string; meta: Meta | null }) {
  const plat = platOf(o.url), m = o.meta || {};
  const meta: Record<string, string> = { title: clip(m.title, 300), author: clip(m.author, 80), handle: clip(m.handle, 61), thumb: /^https:\/\//.test(String(m.thumb || "")) ? String(m.thumb).slice(0, 600) : "" };
  if (/^\d{8,25}$/.test(String(m.vid || ""))) meta.vid = String(m.vid);
  const any = meta.title || meta.author || meta.thumb;
  const lv = Math.max(1, Math.min(99, Math.round(Number(o.lv) || 1)));
  return { id: o.id, user_id: o.uid, who: clip(o.who, 40) || "Member", plat, url: o.url, meta: any ? meta : null, cap: "", photo_url: "", video_url: "", poster: "",
    w: 0, h: 0, dur: 0, rec: "", mine: false, art: ["\u2728", 40, 280], lv };
}

// ---------- the one-line answers a Shortcut shows as its notification (keyed calls answer in plain text) ----------
export const SAY: Record<string, Record<string, string>> = {
  en: { done: "Posted to For You", dup: "Already in For You", link: "No TikTok, YouTube or Instagram link found.", key: "This key is not valid. Make a new one in LOWiSPIKE.", limit: "That's a lot for now. Try again a little later.", off_topic: "This link doesn't look insulin-friendly, so it can't go in For You.", removed: "This can't be posted right now.", fail: "That didn't work. Try again." },
  de: { done: "In Für dich gepostet", dup: "Schon in Für dich", link: "Kein Link von TikTok, YouTube oder Instagram gefunden.", key: "Dieser Schlüssel gilt nicht. Erstelle in LOWiSPIKE einen neuen.", limit: "Das ist gerade viel. Versuch es gleich noch einmal.", off_topic: "Dieser Link wirkt nicht insulinfreundlich, deshalb kann er nicht in Für dich.", removed: "Das kann gerade nicht gepostet werden.", fail: "Das hat nicht geklappt. Versuch es noch einmal." },
  es: { done: "Publicado en Para ti", dup: "Ya está en Para ti", link: "No hay enlace de TikTok, YouTube o Instagram.", key: "Esta clave no vale. Crea una nueva en LOWiSPIKE.", limit: "Es mucho por ahora. Prueba otra vez en un momento.", off_topic: "Este enlace no parece apto para la insulina, así que no puede ir en Para ti.", removed: "Esto no se puede publicar ahora.", fail: "No ha funcionado. Prueba otra vez." },
};
export const say = (k: string, lang: string) => (SAY[lang] || SAY.en)[k] || SAY.en[k] || SAY.en.fail;

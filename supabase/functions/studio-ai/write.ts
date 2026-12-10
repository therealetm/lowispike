// studio-ai/write.ts (9 Dec 2026, Emmanuel: "the logic when generating a text is not working. The text that it generates is nonsensical
// ... like minus signs, dashes or slashes ... worse than what a normal AI would generate. Maybe we have to reimagine the whole thing ...
// instead of making it so complicated ... the texts don't fit the viral swipe file ... make it extremely efficient, effective and easy").
// What went wrong before: every text was forced into the exact line-by-line shape of ONE unrelated viral text ("text N is a remix of
// example N") while the chat's own rule said "remix ONE text", both glued in front of the creator's style and then cut at 3000
// characters; the examples and the creator's saved texts reached the model joined with " / ", so the model wrote slashes back; a weak
// model at temperature 0.2; and when the JSON answer failed, a plain-text fallback split the answer at "---" lines into fragments.
// Now ONE clear prompt per request: the creator's style (their agent file), the swipe-file texts as real examples with their own line
// breaks, a few knowledge passages when asked about a topic, today's ask. Every text that comes back is cleaned (dashes, slashes,
// hashtags, labels, quotes) and checked (a whole thought, a sensible length, not a copy, not a repeat) before it is returned.
// Pure functions only (no network): index.ts calls the model; tests/studio-write.test.cjs imports this file directly.

export type Ex = { screen?: string; hook?: string; text?: string };
export type WriteIn = {
  brief?: string;        // the creator's style / agent file: who they are, topics, audience, voice
  pocket?: string;       // the topic for this batch (one pocket of the niche), optional
  onePov?: boolean;      // one point of view for the whole batch
  say?: string;          // today's ask in the creator's own words (chat), optional
  paste?: string;        // a text to remix (chat "remix it"), optional
  examples?: Ex[];       // swipe file: viral texts on screen
  taste?: string[];      // texts the creator kept or liked (match this level, never repeat)
  avoid?: string[];      // texts they already have (never repeat or reword)
  lens?: number[];       // per text: about how many words fit (from the clip's seconds); empty = the examples' shape
  n: number;             // how many texts
  lang: string;          // language name ("English", "German", ...)
  kind?: "broll" | "spoken";
  knowledge?: string[];  // passages from the creator's Knowledge, optional
  emoji?: boolean;       // the ask wants emoji
};

const LANGS: Record<string, string> = { en: "English", de: "German", es: "Spanish" };
export const langName = (code: string) => LANGS[code] || code || "English";

const one = (s: unknown, n: number) => String(s == null ? "" : s).replace(/\u0000/g, "").trim().slice(0, n);
export const words = (s: string) => String(s || "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/* " / " joins from older app versions back into line breaks */
export const unslash = (s: string) => String(s || "").replace(/\s+\/\s+/g, "\n");
/* older app versions glued batch rules in front of the creator's style; they are not the creator's words */
export function stripRules(bio: string): string {
  return String(bio || "")
    .replace(/HOW TO WRITE THIS BATCH[\s\S]*?\n\n/g, "")
    .replace(/ONE POINT OF VIEW FOR THE WHOLE BATCH[\s\S]*?\n\n/g, "")
    .replace(/TODAY'S JOB \(do this before everything else\)[\s\S]*?\n\n/g, "")
    .trim();
}

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{200D}]/gu;
/* one text, cleaned: no list marks or labels, no quotes around it, no dashes or slashes between words, no hashtags, plain lines */
export function clean(s: unknown, o: { emoji?: boolean } = {}): string {
  let t = String(s == null ? "" : typeof s === "string" ? s : (s as Record<string, unknown>).text || "").replace(/\r/g, "");
  t = t.replace(/\\n/g, "\n");
  t = t.replace(/^\s*(?:text|hook|version|option|variante|texto)\s*\d+\s*[:.)-]\s*/i, "");
  t = t.split("\n").map((l) => l.replace(/^\s*(?:[-–—•*·]+|\d{1,2}[.)])\s+/, "")).join("\n");
  t = t.replace(/^\s*["“”„«»']+|["“”„«»']+\s*$/g, "");
  t = t.replace(/(^|\s)#[\p{L}\p{N}_]+/gu, "$1");
  t = t.replace(/\s+\/\s+/g, "\n");                                     // " / " = a line break that was written out
  t = t.replace(/([\p{L}])\/([\p{L}])/gu, "$1 or $2");                  // and/or, he/she (numbers like 24/7 stay)
  t = t.replace(/\s*[—–]\s*|\s+-{1,2}\s+|\s*--\s*/g, ", ");             // dashes between words become a comma
  t = t.replace(/^\s*-+\s*|\s*-+\s*$/gm, "");                           // a dash at a line's start or end
  t = t.replace(/,\s*([.?!])/g, "$1").replace(/,\s*,/g, ",").replace(/^\s*,\s*|\s*,\s*$/gm, "");
  if (!o.emoji) t = t.replace(EMOJI, "");
  t = t.replace(/\.{4,}/g, "...").replace(/[ \t]+/g, " ");
  const lines = t.split("\n").map((l) => l.trim()).filter(Boolean);
  return lines.slice(0, 8).join("\n").trim();
}

const nk = (s: string) => String(s || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const bag = (s: string) => new Set(nk(s).split(" ").filter((w) => w.length > 2));
export function overlap(a: string, b: string): number {
  const A = bag(a), B = bag(b); if (!A.size || !B.size) return 0;
  let n = 0; A.forEach((w) => { if (B.has(w)) n++; }); return n / Math.min(A.size, B.size);
}
// a text that stops in the middle of a thought ("... and", "... the", "... my")
// changed 10 Dec 2026 (review of owner message 13): only articles, conjunctions and possessives count. A stranded preposition ends
// many punchy lines ("a test you didn't study for", "what you came for", "komm einfach mit"), and the last word keeps its accents
// ("claro que sí" is not "si").
const DANGLING = new Set(["the", "a", "an", "and", "or", "but", "because", "my", "your", "und", "oder", "aber", "weil", "ein", "eine", "el", "la", "los", "las", "y", "o", "pero", "porque"]);
const lastWord = (t: string) => (String(t || "").split("\n").pop() || "").toLowerCase().replace(/[^\p{L}\p{N}']+/gu, " ").trim().split(" ").pop() || "";
export const dangling = (t: string) => DANGLING.has(lastWord(t));
/* what is wrong with a cleaned text, [] when it is good */
export function problems(t: string, o: { max?: number; min?: number; have?: string[]; examples?: string[]; paste?: string } = {}): string[] {
  const p: string[] = [], w = words(t);
  if (!t || w < 3) p.push("short");
  if (o.max && w > Math.round(o.max * 1.6) + 4) p.push("long");
  if (o.min && w < Math.max(3, Math.round(o.min * 0.6))) p.push("short");
  if (/[—–]|\s-\s|\s\/\s|#\w/.test(t)) p.push("marks");
  if (/https?:\/\/|www\./i.test(t)) p.push("link");
  if (dangling(t)) p.push("fragment");
  if (/\b(text|hook|example|beispiel|ejemplo)\s*\d+\b/i.test(t)) p.push("label");
  if ((o.have || []).some((h) => nk(h) === nk(t) || overlap(h, t) >= 0.8)) p.push("repeat");
  if ((o.examples || []).some((e) => overlap(e, t) >= 0.7)) p.push("copy");
  if (o.paste && nk(o.paste) === nk(t)) p.push("same");
  return Array.from(new Set(p));
}

/* the examples' shape in plain numbers: how many words and lines they have */
export function shapeOf(list: string[]) {
  const w = list.map(words).filter(Boolean).sort((a, b) => a - b);
  if (!w.length) return null;
  const ln = list.map((x) => x.split("\n").filter((l) => l.trim()).length).sort((a, b) => a - b);
  const med = (a: number[]) => a[Math.floor(a.length / 2)];
  return { min: w[0], max: w[w.length - 1], med: med(w), lines: med(ln) };
}

/* the examples the model reads: real line breaks, the most viral first, no duplicates, at most 24 */
export function exampleTexts(ex: Ex[] = []): string[] {
  const seen = new Set<string>(), out: string[] = [];
  for (const e of ex) {
    const s = one(unslash(String((e && (e.screen || e.hook)) || "")), 500).replace(/\n{2,}/g, "\n");
    const k = nk(s); if (!k || words(s) < 3 || seen.has(k)) continue;
    seen.add(k); out.push(s); if (out.length >= 24) break;
  }
  return out;
}

export function buildPrompt(x: WriteIn): string {
  const ex = exampleTexts(x.examples), sh = shapeOf(ex), n = Math.max(1, Math.min(14, x.n | 0));
  const brief = one(stripRules(unslash(x.brief || "")), 6000);
  const taste = (x.taste || []).map((s) => one(String(s).replace(/\s*\n+\s*/g, " "), 200)).filter(Boolean).slice(0, 12);
  const avoid = (x.avoid || []).map((s) => one(String(s).replace(/\s*\/\s*|\s*\n+\s*/g, " "), 160)).filter(Boolean).slice(0, 40);
  const lens = (x.lens || []).slice(0, n).map((v) => Math.max(4, Math.min(80, Math.round(Number(v) || 0)))).filter(Boolean);
  const spoken = x.kind === "spoken";
  const parts: string[] = [];
  parts.push(spoken
    ? "You are a top short-video copywriter. You write the text on screen for TALKING videos (TikTok, Reels): it sits at the top for the whole video, the creator reads it out and then talks about it. It has to stop the scroll and make people stay."
    : "You are a top short-video copywriter. You write the text on screen for short vertical videos (TikTok, Reels): one text over a calm B-roll clip, read in a few seconds. It has to stop the scroll and make people stay.");
  parts.push("THE CREATOR (their own description: who they are, what they talk about, who for, how they sound):\n" + (brief || "(not filled in yet: write for a creator about healthy eating and everyday life)"));
  if (x.pocket) parts.push("TOPIC OF THIS BATCH: " + one(x.pocket, 200));
  if (ex.length) {
    parts.push("VIRAL EXAMPLES from the creator's swipe file. These are real texts on screen that went viral. Study them: how the first words hook, the length, the rhythm, the plain everyday words, the point of view, the twist at the end.\n\n" +
      ex.map((e, i) => "Example " + (i + 1) + ":\n" + e).join("\n\n"));
  }
  if (x.knowledge && x.knowledge.length) parts.push("FACTS FROM THE CREATOR'S KNOWLEDGE (use one only when it fits the text; never invent numbers):\n" + x.knowledge.map((k) => "- " + one(String(k).replace(/\s+/g, " "), 700)).join("\n"));
  if (taste.length) parts.push("TEXTS THE CREATOR WROTE AND LIKED (match this voice and level; do not repeat them):\n" + taste.map((s) => "- " + s).join("\n"));
  if (x.paste) parts.push("TODAY: write " + n + " new versions of this text. Same idea, same point of view, about the same length, in clearly different words, each version different from the others:\n<<<\n" + one(unslash(x.paste), 1200) + "\n>>>");
  else if (x.say) parts.push("TODAY'S REQUEST from the creator (follow it for topic, tone and wording): " + one(x.say, 500));
  if (avoid.length) parts.push("ALREADY USED (never repeat or reword these):\n" + avoid.map((s) => "- " + s).join("\n"));
  const rules = [
    "Write " + n + " new texts on screen for this creator, in " + x.lang + ".",
    "Each text is about the creator's own topics, in their voice, written like the viral examples: the same kind of hook, the same rhythm and about the same length" + (sh ? " (the examples have " + sh.min + " to " + sh.max + " words, usually about " + sh.med + ", in about " + sh.lines + (sh.lines === 1 ? " line" : " lines") + ")" : "") + ".",
    lens.length ? "Length per text, in order: " + lens.map((v, i) => "text " + (i + 1) + " about " + v + " words").join(", ") + ". Never more than a few words over." : "",
    "Every text must make complete sense on its own to a stranger scrolling past: a real thought, a real situation or a clear opinion, grammatically correct, nothing random or mixed up. No made-up statistics.",
    x.onePov ? "Use one point of view for all texts (the one most examples use)." : "Vary them: different openings, situations and angles; no two texts start the same way.",
    "Write like a person types a text on screen: plain sentences with only . , ? ! and apostrophes. No dashes of any kind, no slashes, no hashtags, no quotes around the text, no numbering, no labels" + (x.emoji ? "." : ", no emoji.") + " Use a line break between two thoughts when it helps reading.",
    "Do not copy or lightly reword an example; take their pattern, not their words.",
    "No medical claims, no diagnoses, no promises about blood sugar numbers.",
    "Return JSON: {\"texts\": [" + n + " strings]}.",
  ].filter(Boolean);
  parts.push("YOUR TASK:\n" + rules.map((r) => "- " + r).join("\n"));
  return parts.join("\n\n");
}

/* the texts inside a model answer: JSON {texts}, a bare JSON array, or (last resort) one text per paragraph */
export function parseTexts(raw: unknown): string[] {
  if (raw && typeof raw === "object") {
    const r = raw as Record<string, unknown>, a = Array.isArray(raw) ? raw : Array.isArray(r.texts) ? r.texts : null;
    if (a) return (a as unknown[]).map((v) => typeof v === "string" ? v : String((v as Record<string, unknown>)?.text || "")).filter(Boolean);
  }
  const s = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try { return parseTexts(JSON.parse(s)); } catch (_e) { /* not JSON */ }
  const m = /\[[\s\S]*\]/.exec(s); if (m) { try { return parseTexts(JSON.parse(m[0])); } catch (_e) { /* not an array */ } }
  return s.split(/\n\s*\n/).map((x) => x.trim()).filter((x) => words(x) >= 3);
}

/* cleaned and checked: the good ones (in order) and what was thrown out and why */
export function finish(list: string[], x: WriteIn, have: string[] = []) {
  const ex = exampleTexts(x.examples), good: string[] = [], bad: { t: string; why: string[] }[] = [];
  const sh = shapeOf(ex), lens = x.lens || [];
  for (const s of list) {
    const t = clean(s, { emoji: x.emoji }), i = good.length;
    const max = Number(lens[i]) || (sh ? sh.max : 0), min = Number(lens[i]) ? Math.round(Number(lens[i]) * 0.5) : (sh ? sh.min : 0);
    const why = problems(t, { max, min, have: have.concat(good, x.avoid || []), examples: ex, paste: x.paste });
    if (why.length) bad.push({ t, why }); else good.push(t);
  }
  return { good, bad };
}

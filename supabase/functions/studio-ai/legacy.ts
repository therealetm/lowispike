// studio-ai/legacy.ts: the text prompt as it was until 9 Dec 2026 (remix mode: text N forced into the shape of example N, the phone's
// REMIX_RULE glued in front of the creator's style, the creator's saved texts joined with " / "). Used ONLY by the deploy self-test
// (action "selftest") to show the same made-up creator's texts before and after, on the live model. Never used for a real request.
// Delete this file once the comparison is no longer wanted.
const L_OLD: Record<string, string> = { en: "English", de: "German", es: "Spanish" };
export const OLD_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-2.5-flash-lite"];
export const REMIX_RULE = 'HOW TO WRITE THIS BATCH (this rule comes before every other rule): text number N is a remix of example number N, and of no other example. Keep that example\'s shape exactly: the same number of lines, the same line breaks, about the same number of words in each line, the same point of view, the same kind of first line and the same turn at the end. Change the subject and the words to my own topics (below), so that no phrase of the example is left and it does not read like a copy. If the style label or the seconds disagree with the example, the example wins. Plain everyday words. No hashtags, no emojis, no quotes around it.';
export function legacyRemixPrompt(exL: string[], bioIn: string, taste: string[], lang: string): string {
  const clip = (s: unknown, n: number) => String(s == null ? "" : s).trim().slice(0, n);
  const clips = exL.map((_t, i) => ({ like: i + 1 }));
  const wn = (t: string) => t.split(/\s+/).filter(Boolean).length, ln = (t: string) => t.split(/\n+/).filter((l) => l.trim()).length;
  const tail = taste.length ? "\n\nTexts I already made and kept (my taste: match this voice and level, never repeat or reword them):" + taste.map((t) => "\n- " + t.replace(/\s*\n+\s*/g, " / ")).join("") : "";
  const body = { bio: (REMIX_RULE + "\n\n" + bioIn + tail).slice(0, 3000) };
  return [
        "You write the text on screen for short vertical videos (TikTok / Reels): one text over a calm B-roll clip. Each text you write is a remix of ONE viral text that already worked.",
        "For every number below: read its viral text, then write one new text with the same shape. Keep the number of lines, the line breaks, about the same number of words in each line, the point of view (I / you / nobody), the kind of first line (question, confession, claim, list, number) and the turn at the end. Change the subject to the creator's own topics, and change the words: no phrase of the viral text may be left, and two of your texts must never share a first line.",
        clips.map((c, i) => { const t = exL[c.like - 1]; return "Text " + (i + 1) + " (" + ln(t) + " lines, about " + wn(t) + " words). Viral text to remix:\n" + t.split(/\n+/).map((l) => "   " + l.trim()).filter((l) => l.trim()).join("\n"); }).join("\n\n"),
        "The creator, in their own words (topics, audience, voice; take the subject of each text from here, never quote it as a whole, and never repeat or reword a text listed in it as already there):\n" + clip(body.bio, 3000),
        "Plain everyday words, the way the viral text is written (lowercase stays lowercase). No hashtags, no emojis unless the viral text has them, no quotes around it. Never longer than the viral text by more than a few words.",
        "No medical claims, no diagnoses, no promises about blood sugar numbers.",
        "Write in " + (L_OLD[lang] || "English") + ", also when the viral text is in another language.",
      ].join("\n\n");
}
/* the made-up creator of the self-test (no real person, no real account): a style text and ten viral-style texts on screen */
export const FIXTURE = {
  brief: "I'm a dad in my forties with type 2 diabetes. I lost a lot of weight by cooking simple low carb food at home and walking every day. " +
    "I talk to people who feel stuck with their weight or their blood sugar: no fancy gym, no strict diets, just honest everyday habits. " +
    "My voice: honest, a bit funny, lowercase, short sentences, like texting a friend.",
  examples: [
    "the older i get the more i realize\nnobody is coming to save you",
    "how do i explain to my family that i'm not on a diet\ni just stopped eating like i hate myself",
    "if someone offered you a million dollars to quit sugar for a year, would you take it?",
    "nobody talks about how lonely it gets\nwhen you're the only one at the table not eating the bread",
    "me acting normal after my doctor said the word prediabetes",
    "my goal this year is simple\nless people pleasing\nmore vegetables",
    "things i stopped buying after losing 100 pounds",
    "is it normal to miss the person you were before you got healthy?",
    "you don't need motivation\nyou need a fridge that doesn't betray you",
    "the day i stopped weighing myself every morning\nwas the day i started losing weight",
  ],
  taste: ["walking after dinner did more for me\nthan any supplement ever did"],
};

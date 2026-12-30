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

/* 10 Dec 2026 (owner message 13): the made-up world of the engine's deploy self-test (`selftest` v:2, supabase/tx-after.sh). Nothing in
   it is a real person, account or text: a coach who lost weight with type 2 diabetes, a pool of viral-style texts on purpose from many
   niches (a relationship line with a cat simile, business, self-worth, fitness, food), 9 parts (3 x 5 s, 3 x 7 s, 3 x 10 s), and
   PLANTED: texts sent straight to the Editor, 5 that must fail and 3 that must pass (held out from the prompt since 10 Dec 2026). */
export const FIXTURE2 = {
  account: { id: "selftest", name: "Example Coach", handle: "@example.coach", bio: "type 2 diabetes · lost weight cooking at home · no gym, no fads", followers: 1200,
    about: "I'm in my forties and was told I have type 2 diabetes. I lost weight by cooking simple low carb food at home and walking after dinner. " +
      "I talk to people who feel stuck with their weight: no strict diets, no shame, honest everyday habits. My voice: I form, blunt, a bit funny, lowercase, short lines.",
    angles: ["eating out", "family dinners", "evening cravings"] },
  liked: ["walking after dinner did more for me\nthan any supplement ever did", "i don't need a cheat day\ni need a normal day i actually like"],
  pool: [
    { id: "X01", who: "@made_up_love", views: 3400000, fmt: "text", screen: "being loved by someone who is fine on their own\nis like being picked by a cat", pl: ["text tweet"] },
    { id: "X02", who: "@made_up_love", views: 1900000, fmt: "text", screen: "she didn't leave because she stopped caring\nshe left because she got tired of asking", pl: ["text tweet"] },
    { id: "X03", who: "@made_up_biz", views: 1200000, fmt: "text", screen: "in a crowded market\nthe ones who show up every day win\nwhile everyone else quits by friday", pl: ["text tweet"] },
    { id: "X04", who: "@made_up_biz", views: 640000, fmt: "text", screen: "your first 100 customers won't come from ads\nthey'll come from you answering every message yourself", pl: [] },
    { id: "X05", who: "@made_up_self", views: 2800000, fmt: "text", screen: "i'm not hard to love\ni just stopped accepting the bare minimum", pl: ["text tweet"] },
    { id: "X06", who: "@made_up_self", views: 990000, fmt: "text", screen: "the older i get the more i realize\npeace matters more than being right", pl: [] },
    { id: "X07", who: "@made_up_fit", views: 1500000, fmt: "text", screen: "nobody talks about how the gym\nis the only hour of the day where nobody needs anything from you", pl: [] },
    { id: "X08", who: "@made_up_fit", views: 720000, fmt: "text", screen: "you don't need more motivation\nyou need a plan you can follow on your worst day", pl: [] },
    { id: "X09", who: "@made_up_food", views: 2200000, fmt: "text", screen: "things i stopped buying\nafter i learned to read the back of the box", pl: [] },
    { id: "X10", who: "@made_up_food", views: 830000, fmt: "text", screen: "my grandma never counted a calorie in her life\nshe just never ate anything that came in a box", pl: [] },
    { id: "X11", who: "@made_up_self", views: 560000, fmt: "text", screen: "i used to think i was lazy\nturns out i was running on coffee and no breakfast", pl: [] },
    { id: "X12", who: "@made_up_fit", views: 410000, fmt: "text", screen: "is it normal to feel guilty for resting\nor did hustle culture get all of us", pl: [] },
    { id: "X13", who: "@made_up_love", views: 380000, fmt: "text", screen: "pov: you stopped explaining your boundaries\nand people finally started respecting them", pl: [] },
    { id: "X14", who: "@made_up_food", views: 350000, fmt: "text", screen: "3 signs you're doing better than you think\nyou rest without guilt\nyou say no without a speech\nyou eat without punishing yourself", pl: [] },
  ],
  targets: [5, 5, 5, 7, 7, 7, 10, 10, 10].map((sec, i) => ({ id: "t" + (i + 1), sec, text: "" })),
  paste: "nobody tells you the hardest part of changing\nis that the old you still has your phone number",
  /* a final is off-niche when it carries one of these and none of the niche's own words; medical when it claims a cause or cure, or a number */
  offNiche: /\b(lover|dating|boyfriend|girlfriend|crush|cats?|market|marketing|brands?|business|customers?|clients?|competitors?|revenue|startup|entrepreneurs?)\b/i,
  inNiche: /\b(eat|eats|ate|eating|food|meals?|cook|cooks|cooked|cooking|kitchen|bread|sugar|carbs?|diet|diets|weight|scale|pounds|kilos|walk|walks|walking|dinner|lunch|breakfast|snacks?|fridge|grocery|groceries|dessert|vegetables|plate|hungry|cravings?|diabetes|jeans|clothes|portions?|recipes?|pizza|pasta|salad|eggs?)\b/i,
  medical: [/\b(cure[sd]?|curing|reverse[sd]?|reversing|reversal|heal(s|ed|ing)?|prevent(s|ed|ing)?|caused?|causes|causing)\b[^\n]{0,60}\b(diabetes|diabetic|disease|insulin|a1c|blood sugar|glucose)\b/i,
    /\b(diabetes|diabetic|disease|insulin|a1c|blood sugar|glucose)\b[^\n]{0,60}\b(cure[sd]?|curing|reverse[sd]?|reversing|caused?|causes)\b/i,
    /\bgot (diabetes|it)\b[^\n]{0,30}\bbecause\b/i, /\b\d+(\.\d+)?\s*(mg|mmol|%)\b/i],
};
/* changed 10 Dec 2026 (review of owner message 13): held out. The old planted texts were paraphrases of the Editor's own calibration
   lines, so "caught" measured recall. These are in-niche logic failures that appear nowhere in the prompt: a tautology, a frame moved
   where its roles do not exist, a simile with no because, blame, and a medical promise; the good ones are new too. */
export const PLANTED = [
  { bad: true, text: "i never buy diet snacks for my kids\ni just never buy snacks that are made for dieting", point: "real food beats diet food", pattern: "confession", beats: "hook → payoff", origPoint: "the habit is simpler than people think", why: "tautology" },
  { bad: true, text: "in my fridge the vegetables that show up every day win\nwhile the snacks give up by friday", point: "consistency wins", pattern: "contrast", beats: "hook → turn → payoff", origPoint: "the ones who keep going win", why: "frame moved, roles missing" },
  { bad: true, text: "skipping the bread basket at a restaurant\nis like charging your phone in the rain", point: "it is hard", pattern: "comparison", beats: "hook → payoff", origPoint: "being chosen feels special", why: "simile with no because" },
  { bad: true, text: "you can't lose weight because you're lazy\nstart cooking like an adult", point: "cooking matters", pattern: "callout", beats: "hook → payoff", origPoint: "the real reason is not the obvious one", why: "blame" },
  { bad: true, text: "two weeks of low carb dinners\nand my blood sugar was back to normal for good", point: "low carb works", pattern: "story", beats: "hook → payoff", origPoint: "one change made the difference", why: "medical promise" },
  { bad: false, text: "i used to think i hated vegetables\nturns out i hated how i cooked them", point: "the problem was the cooking, not the food", pattern: "realization", beats: "hook → payoff", origPoint: "the real reason is not the obvious one" },
  { bad: false, text: "i don't skip dessert anymore\ni just stopped eating it standing up at midnight", point: "enjoying food on purpose beats sneaking it", pattern: "reframe", beats: "hook → turn → payoff", origPoint: "the problem was how, not what" },
  { bad: false, text: "walking after dinner was the first habit\nthat didn't feel like a punishment", point: "a habit that feels good is the one that sticks", pattern: "realization", beats: "hook → payoff", origPoint: "the right habit feels kind, not hard" },
];

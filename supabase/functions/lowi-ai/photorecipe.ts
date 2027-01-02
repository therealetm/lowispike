/* lowi-ai "photorecipe" (19 Dec 2026, follow-meals.js; the owner, 17 Dec 2026: "all the user has to do is post the picture of the food
   into the community ... That then gets converted into a recipe"). Pure rules, no I/O; index.ts does the reading, the AI call and the
   cache (public.meal_recipes, once per photo and language).
   A recipe here is: a title, the ingredients with rough amounts, 3 to 6 short steps. It carries NO nutrition numbers and NO health or
   medical words: the insulin-friendliness label shown beside it is the one the photo already got when it was posted (the #l= part of
   the post), never a new judgement. */
export const MEAL_RE = /^\u{1F37D}\uFE0F? (https:\/\/vnfwmifmsfecascwaody\.supabase\.co\/storage\/v1\/object\/public\/media\/[A-Za-z0-9_-]{6,64}\/meal-[A-Za-z0-9_-]{4,80}\.(?:jpe?g|webp|png))#l=(low|mid|high)&n=([A-Za-z0-9%._~!*'()-]{1,400})(?=\s|$)/u;
const clip = (s: unknown, n: number) => String(s == null ? "" : s).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);

/* a Community meal post's own facts: the picture, the label it got, the dish name. null when the body is not a meal post */
export function mealOf(body: unknown): { src: string; lvl: string; name: string } | null {
  const m = MEAL_RE.exec(String(body || "")); if (!m) return null;
  let name = ""; try { name = decodeURIComponent(m[3]); } catch (_e) { name = ""; }
  name = clip(name, 80); if (!name) return null;
  return { src: m[1], lvl: m[2], name };
}
/* the foods the photo check recognised (messages.meal.items): names and portions only */
export function foodsOf(meal: unknown): { name: string; portion: string }[] {
  const it = meal && typeof meal === "object" && Array.isArray((meal as { items?: unknown }).items) ? (meal as { items: unknown[] }).items : [];
  return it.slice(0, 14).map((x) => ({ name: clip(x && (x as { name?: unknown }).name, 60), portion: clip(x && (x as { portion?: unknown }).portion, 30) })).filter((x) => x.name);
}
export function prompt(name: string, foods: { name: string; portion: string }[], language: string) {
  return [
    "This is a photo of a home-cooked meal a person shared. Dish: " + name + ".",
    foods.length ? "Foods a photo check recognised on the plate: " + foods.map((f) => f.name + (f.portion ? " (" + f.portion + ")" : "")).join(", ") + "." : "",
    "Write a short recipe another home cook could follow to make this plate for one person, in " + language + ".",
    "title: the dish in a few words. ingredients: 3 to 12 items, each with a rough everyday amount (like \"150 g\", \"1 handful\", \"2 tbsp\", \"1/2\"); only what is on the plate or clearly needed to cook it (oil, salt). steps: 3 to 6 short steps, one sentence each, plain kitchen language.",
    "Rules: no calories, no grams of carbs, protein, sugar or fat, no nutrition numbers of any kind. Nothing about health, blood sugar, insulin, weight, diets or medicine. No brand names. If the picture is not food, return an empty ingredients list.",
    "Return JSON.",
  ].filter(Boolean).join("\n");
}
export const SCHEMA = { type: "OBJECT", properties: { title: { type: "STRING" }, ingredients: { type: "ARRAY", items: { type: "OBJECT", properties: { name: { type: "STRING" }, amount: { type: "STRING" } }, required: ["name"] } }, steps: { type: "ARRAY", items: { type: "STRING" } } }, required: ["title", "ingredients", "steps"] };

/* 2 Jan 2027, "edit the meal" (meal-edit.js): the person says what is different ("I mix the cocoa with water and pour it on top"); mealfix then
   also gives back the recipe with their change in it. recipeOf = what the app sent along, or null. */
export type Recipe = { title: string; ing: { n: string; q: string }[]; steps: string[] };
export function recipeOf(r: unknown): { ing: { n: string; q: string }[]; steps: string[] } | null {
  if (!r || typeof r !== "object") return null; const o = r as { ing?: unknown; steps?: unknown };
  const ing = (Array.isArray(o.ing) ? o.ing : []).slice(0, 14).map((x) => ({ n: clip(x && (x as { n?: unknown }).n, 60), q: clip(x && (x as { q?: unknown }).q, 24) })).filter((x) => x.n);
  return { ing, steps: (Array.isArray(o.steps) ? o.steps : []).slice(0, 10).map((s) => clip(s, 300)).filter(Boolean) };
}
export function fixLines(r: { ing: { n: string; q: string }[]; steps: string[] }): string {
  return [
    "The recipe as it stands now. Ingredients: " + JSON.stringify(r.ing) + ". Steps, in order: " + JSON.stringify(r.steps) + ".",
    "Also rewrite this recipe (`ingredients`, `steps`) so that it says exactly what the person says: how they prepare it, what is mixed with what, what goes on top and in which order. They are right, the old steps were only guessed from a photo. Keep every step they did not talk about. 2 to 8 short steps, one sentence each, plain kitchen language. No calories, no nutrition numbers, nothing about health.",
  ].join("\n");
}
/* the person's own recipe in another language: their words, only translated (never written from the photo again) */
export function translatePrompt(r: { title?: string; ing: { n: string; q: string }[]; steps: string[] }, language: string): string {
  return ["Translate this recipe into " + language + ". Same title, same ingredients in the same order, same steps in the same order, nothing added, nothing left out, no comments. What is already in " + language + " stays as it is.",
    JSON.stringify({ title: r.title || "", ingredients: r.ing.map((x) => ({ name: x.n, amount: x.q })), steps: r.steps }), "Return JSON."].join("\n");
}
/* an edited recipe out of the AI's answer: two steps are not needed, one is enough */
export function cleanEdited(j: unknown): { ing: { n: string; q: string }[]; steps: string[] } | null {
  const o = (j && typeof j === "object" ? j : {}) as { ingredients?: unknown; steps?: unknown };
  const ing = (Array.isArray(o.ingredients) ? o.ingredients : []).slice(0, 14).map((x) => ({ n: clip(x && (x as { name?: unknown }).name, 60), q: clip(x && (x as { amount?: unknown }).amount, 24) })).filter((x) => x.n && !BANNED.test(x.n + " " + x.q));
  const steps = (Array.isArray(o.steps) ? o.steps : []).map((s) => clip(s, 300)).filter((s) => s && !BANNED.test(s)).slice(0, 8);
  return ing.length && steps.length ? { ing, steps } : null;
}

/* words a recipe line may not carry (nutrition numbers, health and medical claims), in the three languages */
export const BANNED = /\b(k?cal|kalorien?|calor[ií]as?|kilojoule|kj)\b|\d\s*(g|gramm|grams?|gramos)\s+(of\s+|de\s+)?(carbs?|carbohydrates?|kohlenhydrate|carbohidratos|hidratos|(?:protein|eiwei(ß|ss)|prote[ií]na)(?!s?[\s-]*(?:powder|pulver|en polvo))|sugar|zucker|az[uú]car|fat|fett|grasa|fib(er|re)|ballaststoffe|fibra)|blood sugar|blutzucker|az[uú]car en sangre|gluc(ose|osa)|glukose|insulin|diabet|glyc?[ae]mi|gluc[eé]mi|cholesterin|cholesterol|colesterol|blood pressure|blutdruck|lose weight|weight loss|abnehm|adelgaz|bajar de peso|detox|heals?\b|heilt|cura\b|cures?\b|treats?\b|behandelt|medic|medik|arzt|doctor|m[eé]dico|therap|terap/i;

/* what the AI returned -> the recipe the app shows, or null when it is not a usable recipe */
export function cleanRecipe(j: unknown, fallbackTitle: string): { title: string; ing: { n: string; q: string }[]; steps: string[] } | null {
  const o = (j && typeof j === "object" ? j : {}) as { title?: unknown; ingredients?: unknown; steps?: unknown };
  const ing = (Array.isArray(o.ingredients) ? o.ingredients : []).slice(0, 14)
    .map((x) => ({ n: clip(x && (x as { name?: unknown }).name, 60), q: clip(x && (x as { amount?: unknown }).amount, 24) }))
    .filter((x) => x.n && !BANNED.test(x.n)).map((x) => (BANNED.test(x.q) ? { n: x.n, q: "" } : x));
  const steps = (Array.isArray(o.steps) ? o.steps : []).map((s) => clip(s, 220)).filter((s) => s && !BANNED.test(s)).slice(0, 6);
  if (ing.length < 2 || steps.length < 2) return null;
  let title = clip(o.title, 80); if (!title || BANNED.test(title)) title = clip(fallbackTitle, 80);
  return { title, ing, steps };
}

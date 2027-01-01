/* docs/COOK-PICTURES.md: the list of step photos for the cooking carousel (cook-slides.js, eat-pics.js step()).
   node tools/cook-pictures.cjs recipes.json   recipes.json: {out: {key: {n, steps, ids}}} as the Kitchen registers its recipes in English.
   What has a photo already (STEPS, OLD_STEPS) is left out. */
const fs = require('fs'), path = require('path'), P = require('../eat-pics.js'), R = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')).out;
const todo = Object.keys(R).map(k => ({ k, n: R[k].n, steps: R[k].steps, pic: P.src(R[k].ids[0]) })).map(r => Object.assign(r, { miss: r.steps.map((s, i) => [i, s]).filter(x => !P.step(r.k, x[0], r.steps.length)) })).filter(r => r.miss.length);
const E = require('../eat-core.js'), U = E.U ? Object.keys(E.U).filter(k => k !== 'ok' && k !== 'other' && !P.usual(k)).map(k => [k, E.U[k][0][0]]) : [];
const n = todo.reduce((a, r) => a + r.miss.length, 0);
fs.writeFileSync(path.join(__dirname, '../docs/COOK-PICTURES.md'), `# Cooking pictures for LOWiSPIKE: one photo for every step

You are the picture maker. When somebody cooks in the app, they swipe through the recipe like a carousel on Instagram or TikTok: one picture, one step. Make those pictures with your own image generator. Nobody has to answer a question first. Start now, in this chat.

## Three jobs, in this order

1. **The shopping list first:** read https://github.com/therealetm/lowispike/blob/main/docs/SHOP-PICTURES.md and do it, if the branch \`shop-pictures\` does not hold all of its pictures yet.
2. **Then the ${U.length} everyday meals** (the "before" of the food vlog, list right below): a phone photo of an ordinary plate at home, on a light wooden kitchen table in daylight, upright 4:5, no writing, no brand, no people. Each meal looks different. It looks tasty and normal, never ugly. Same branch \`cook-pictures\`, folder \`fy-img/usual-new/\`.
3. **Then the steps:** ${n} pictures for ${todo.length} recipes.

## The everyday meals

${U.map(x => `- \`usual-${x[0]}.jpg\` – ${x[1]}`).join('\n')}

## How every step picture looks

- **Upright, 4:5** (1024 x 1280). It fills most of a phone. The words stand below it in the app, so there is **no writing in the picture**: no text, no numbers, no logo, no brand, no label.
- **The moment in the middle of doing it.** "Dice the onion" is a knife halfway through an onion, not a bowl of diced onion. Hands may be seen, a face never.
- **Only this step.** Show the food as it looks after the steps before it. Nothing that is added later.
- **One recipe is one cooking session:** the same board, the same pan, the same bowl, the same hands in all of its pictures. Make all pictures of one recipe one after the other.
- **No two pictures alike.** Change the distance and the angle from step to step: from above, close up, from the side.
- **The same place as all pictures of the app:** a dark slate table, almost black, soft daylight from a window on the left. Every recipe has a link to its finished dish: match that look, and the last step must lead to exactly that dish.
- **A real photo of real food.** Natural colours, steam and oil where they belong. Not painted, not 3D, no advert look.

## Check every picture yourself before you hand it over

Does it show exactly this step? Could somebody who cannot read follow it? Is every ingredient the right one? Five fingers on a hand? No writing? If not, make it again.

## How to hand them over

- Real jpg files, each under 700 KB, named exactly as in the list: recipe, a dash, the number of the step, for example \`bolo-1.jpg\`. Not their text form (base64).
- GitHub, repository \`therealetm/lowispike\`, new branch **\`cook-pictures\`**, folder \`fy-img/steps-new/\`. Only add files there. Do not touch \`main\`, do not open a pull request. **Upload after every finished recipe:** each recipe shows in the app as soon as it is in.
- If you cannot reach GitHub: one zip file, \`cook-pictures.zip\`.
- If your hourly limit stops you: say which recipe you got to and go on from there when I write "go on".

## The list

${todo.map(r => `### ${r.n}\n\n${r.pic ? `Finished dish: https://lowispike.com/${r.pic.replace(/^\.\//, '')}\n\n` : ''}${r.miss.map(([i, s]) => `- \`${r.k}-${i + 1}\` – ${s}`).join('\n')}`).join('\n\n')}
`);
console.log(n, 'pictures,', todo.length, 'recipes');

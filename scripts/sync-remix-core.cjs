#!/usr/bin/env node
/* 27 Dec 2026 (Remix): the ai-media function reads a video's words, writes the scenes and builds the instructions for a first
   picture and its video with EXACTLY the rules the phone uses (studio/remix-core.js: the lists the AI may answer from, the limits,
   the checks for copied sentences and for claims, the prompt builders). A function is deployed as the .ts files of its own folder
   (supabase/tx-deploy.sh), so the copy lives in supabase/functions/ai-media/:
     remix-core.ts = studio/remix-core.js as a module (the whole file, unchanged, between two wrapper lines)
   Run it after every change to studio/remix-core.js:   node scripts/sync-remix-core.cjs
   tests/studio-remix-20261227.test.cjs fails while the copy differs.   --check prints what differs and writes nothing. */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const files = () => ({
    'remix-core.ts': '// @ts-nocheck\n// DO NOT EDIT HERE: this is studio/remix-core.js, unchanged, written by scripts/sync-remix-core.cjs.\nconst module = { exports: {} };\n' + read('studio/remix-core.js') + '\nexport default module.exports;\n'
});
if (require.main === module) {
    const out = files(), dir = path.join(root, 'supabase/functions/ai-media'), check = process.argv.includes('--check'); let bad = 0;
    for (const f of Object.keys(out)) {
        const p = path.join(dir, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
        if (check) { if (old !== out[f]) { bad++; console.error(f + ' differs'); } } else { fs.writeFileSync(p, out[f]); console.log(f + ' written (' + out[f].length + ' bytes)'); }
    }
    if (bad) process.exit(1);
}
module.exports = { files };

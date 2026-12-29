#!/usr/bin/env node
/* 27 Dec 2026 (evening), "Connect your AI": the studio-mcp function speaks to a person's AI assistant with EXACTLY the code the
   tests run and the Studio page uses (studio/connect-core.js: the protocol, the tools, the checks, the words), and it judges a
   queued script with the video maker's own rules (studio/remix-core.js). A function is deployed as the .ts files of its own folder
   (supabase/tx-deploy.sh), so the copies live in supabase/functions/studio-mcp/:
     connect-core.ts = studio/connect-core.js as a module (the whole file, unchanged, between two wrapper lines)
     remix-core.ts   = studio/remix-core.js   as a module (the same way; ai-media has its own copy from scripts/sync-remix-core.cjs)
     push-logic.ts   = supabase/functions/n1-push/logic.ts (29 Dec 2026: the app's own push code, for "your video is ready"; a function
                       cannot reach into another function's folder when it goes live)
   Run it after every change to one of these files:   node scripts/sync-connect-core.cjs
   tests/studio-connect-20261227.test.cjs fails while a copy differs.   --check prints what differs and writes nothing. */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const wrap = f => '// @ts-nocheck\n// DO NOT EDIT HERE: this is ' + f + ', unchanged, written by scripts/sync-connect-core.cjs.\nconst module = { exports: {} };\n' + read(f) + '\nexport default module.exports;\n';
const files = () => ({ 'connect-core.ts': wrap('studio/connect-core.js'), 'remix-core.ts': wrap('studio/remix-core.js'),
    'push-logic.ts': '// DO NOT EDIT HERE: this is supabase/functions/n1-push/logic.ts, unchanged, written by scripts/sync-connect-core.cjs.\n' + read('supabase/functions/n1-push/logic.ts') });
/* 29 Dec 2026, "one Yes": ai/index.html, the short address a person hands to their assistant, is the function's own help
   (connect-core.js helpDoc) as a small page. The backend's address is the one the Studio page uses (studio/index.html SBURL). */
const page = () => {
    const base = (/var SBURL = '(https:\/\/[a-z0-9]+\.supabase\.co)'/.exec(read('studio/index.html')) || [])[1];
    if (!base) throw new Error('SBURL not found in studio/index.html');
    delete require.cache[require.resolve('../studio/connect-core.js')];
    return require('../studio/connect-core.js').helpPage(base);
};
if (require.main === module) {
    const out = files(), dir = path.join(root, 'supabase/functions/studio-mcp'), check = process.argv.includes('--check'); let bad = 0;
    for (const f of Object.keys(out)) {
        const p = path.join(dir, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
        if (check) { if (old !== out[f]) { bad++; console.error(f + ' differs'); } } else { fs.writeFileSync(p, out[f]); console.log(f + ' written (' + out[f].length + ' bytes)'); }
    }
    const ai = path.join(root, 'ai/index.html'), want = page();
    if (check) { if (!fs.existsSync(ai) || fs.readFileSync(ai, 'utf8') !== want) { bad++; console.error('ai/index.html differs'); } }
    else { fs.mkdirSync(path.dirname(ai), { recursive: true }); fs.writeFileSync(ai, want); console.log('ai/index.html written (' + want.length + ' bytes)'); }
    if (bad) process.exit(1);
}
module.exports = { files, page };

#!/usr/bin/env node
/* 27 Dec 2026 (evening), "Connect your AI": the studio-mcp function speaks to a person's AI assistant with EXACTLY the code the
   tests run and the Studio page uses (studio/connect-core.js: the protocol, the tools, the checks, the words), and it judges a
   queued script with the video maker's own rules (studio/remix-core.js). A function is deployed as the .ts files of its own folder
   (supabase/tx-deploy.sh), so both copies live in supabase/functions/studio-mcp/:
     connect-core.ts = studio/connect-core.js as a module (the whole file, unchanged, between two wrapper lines)
     remix-core.ts   = studio/remix-core.js   as a module (the same way; ai-media has its own copy from scripts/sync-remix-core.cjs)
   Run it after every change to either file:   node scripts/sync-connect-core.cjs
   tests/studio-connect-20261227.test.cjs fails while a copy differs.   --check prints what differs and writes nothing. */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const wrap = f => '// @ts-nocheck\n// DO NOT EDIT HERE: this is ' + f + ', unchanged, written by scripts/sync-connect-core.cjs.\nconst module = { exports: {} };\n' + read(f) + '\nexport default module.exports;\n';
const files = () => ({ 'connect-core.ts': wrap('studio/connect-core.js'), 'remix-core.ts': wrap('studio/remix-core.js') });
if (require.main === module) {
    const out = files(), dir = path.join(root, 'supabase/functions/studio-mcp'), check = process.argv.includes('--check'); let bad = 0;
    for (const f of Object.keys(out)) {
        const p = path.join(dir, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
        if (check) { if (old !== out[f]) { bad++; console.error(f + ' differs'); } } else { fs.writeFileSync(p, out[f]); console.log(f + ' written (' + out[f].length + ' bytes)'); }
    }
    if (bad) process.exit(1);
}
module.exports = { files };

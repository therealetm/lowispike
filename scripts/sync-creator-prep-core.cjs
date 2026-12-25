#!/usr/bin/env node
/* 25 Dec 2026 (Creator pages): the creator-prep function brings a Linktree over for a page the owner prepares. It must read the
   page, sort what it finds and copy the pictures with EXACTLY the rules the app and the page-import function use, so it gets
   copies of those files and never a parser of its own. A function is deployed as the .ts files of its own folder
   (supabase/tx-deploy.sh), so the copies live in supabase/functions/creator-prep/:
     core.ts         = supabase/functions/page-import/core.ts      (which address is read, how, what is taken from it; byte for byte)
     page-import.ts  = supabase/functions/page-import/handler.ts   (pics(): a link's picture into a member's own folder; byte for byte)
     kit-core.ts     = page-kit-core.js    as a module (the whole file, unchanged, between two wrapper lines)
     guide-core.ts   = page-guide-core.js  as a module (the whole file, unchanged; found(), absorb(), picAsk(), picMap(), finish())
   Run it after every change to page-import-core.js (after scripts/sync-page-import-core.cjs), page-kit-core.js,
   page-guide-core.js or the page-import handler:   node scripts/sync-creator-prep-core.cjs
   tests/creator-prep-20261225.test.cjs fails while a copy differs.   --check prints what differs and writes nothing. */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const HEAD = (from, by) => '// @ts-nocheck\n// DO NOT EDIT HERE: this is ' + from + ', unchanged, written by scripts/sync-creator-prep-core.cjs.\n' + by;
const files = () => ({
    'core.ts': read('supabase/functions/page-import/core.ts'),
    'page-import.ts': read('supabase/functions/page-import/handler.ts'),
    'kit-core.ts': HEAD('page-kit-core.js', 'const module = { exports: {} };\n') + read('page-kit-core.js') + '\nexport default module.exports;\n',
    'guide-core.ts': HEAD('page-guide-core.js', 'import KIT from "./kit-core.ts";\nconst module = { exports: {} }, require = (_name) => KIT;\n') + read('page-guide-core.js') + '\nexport default module.exports;\n'
});
if (require.main === module) {
    const out = files(), dir = path.join(root, 'supabase/functions/creator-prep'), check = process.argv.includes('--check'); let bad = 0;
    for (const f of Object.keys(out)) {
        const p = path.join(dir, f), old = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
        if (check) { if (old !== out[f]) { bad++; console.error(f + ' differs'); } } else { fs.writeFileSync(p, out[f]); console.log(f + ' written (' + out[f].length + ' bytes)'); }
    }
    if (bad) process.exit(1);
}
module.exports = { files };

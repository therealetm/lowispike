'use strict';
/* 30 Dec 2026: copies supabase/functions/_shared/helper.ts into every function that uses it (a function is deployed with the .ts files of
   its own folder only, supabase/tx-deploy.sh). Run it after every change of the original; tests/studio-own-ai-20261230.test.cjs checks the copies. */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..', 'supabase', 'functions');
const USES = ['studio-ai', 'ai-media', 'knowledge', 'knowledge-voice', 'tx'];
const src = fs.readFileSync(path.join(root, '_shared', 'helper.ts'), 'utf8'), note = '// COPY of supabase/functions/_shared/helper.ts (scripts/sync-helper.cjs). Change it there.\n';
if (require.main === module) for (const f of USES) fs.writeFileSync(path.join(root, f, 'helper.ts'), note + src);
module.exports = {USES, src, note};

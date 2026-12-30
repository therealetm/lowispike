'use strict';
/* 9 Dec 2026: an edge function's TypeScript as one plain script for node's vm: types stripped, its own local imports ("./write.ts")
   put in place (they are deployed with it, supabase/tx-deploy.sh sends every .ts of the folder), "export" words removed */
const fs = require('fs'), path = require('path'), strip = require('node:module').stripTypeScriptTypes;
function edgeSource(file) {
  const abs = path.resolve(__dirname, '..', file), dir = path.dirname(abs), seen = new Set();
  const inl = (src) => src.replace(/^import\s+\{[^}]*\}\s+from\s+"(\.\/[^"]+\.ts)";\s*$/gm, (_m, rel) => {
    const p = path.join(dir, rel); if (seen.has(p)) return ''; seen.add(p);
    return inl(fs.readFileSync(p, 'utf8').replace(/^export type \w+ = \{\n[\s\S]*?^\};$/gm, '')/* 30 Dec 2026: a type over several lines first (helper.ts) */.replace(/^export type [^;]*;$/gm, '').replace(/^export type \w+ = \{[\s\S]*?^\};$/gm, ''));
  });
  return strip(inl(fs.readFileSync(abs, 'utf8'))).replace(/^export /gm, '');
}
module.exports = { edgeSource };

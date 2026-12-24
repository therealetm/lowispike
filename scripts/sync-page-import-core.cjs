#!/usr/bin/env node
/* 24 Dec 2026: writes supabase/functions/page-import/core.ts from page-import-core.js (the part between the two @core marks),
   so the server reads a page with exactly the rules the tests run. Run it after every change to page-import-core.js:
   node scripts/sync-page-import-core.cjs      (tests/page-guide-20261224.test.cjs fails while the two differ) */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'page-import-core.js'), 'utf8');
const m = /\/\* @core:start \*\/\n([\s\S]*?)\/\* @core:end \*\//.exec(src);
if (!m) { console.error('page-import-core.js has no @core marks'); process.exit(1); }
const out = '// @ts-nocheck\n// page-import: the rules (which address may be read, how, and what is taken from the page).\n' +
    '// DO NOT EDIT HERE: this is page-import-core.js between its two @core marks, written by scripts/sync-page-import-core.cjs.\n' +
    '/* @core:start */\n' + m[1] + '/* @core:end */\n' +
    'export { HOSTS, LIM, UA, PIC_HOSTS, PIC_BASE, PIC_KINDS, okName, norm, sameTarget, fetchPage, picUrl, picKind, fetchPic, httpsUrl, mailOf, parse, run };\n';
fs.writeFileSync(path.join(root, 'supabase/functions/page-import/core.ts'), out);
console.log('core.ts written (' + out.length + ' bytes)');

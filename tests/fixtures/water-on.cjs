/* 27 Dec 2026 (the owner: "water logging shouldn't be a thing anymore. Nobody does that, and people can abuse it. Fasting can also
   be abused, so let's remove that."): water logging and the fasting score are closed behind one switch per module
   (`const WATER_OFF = true;`, `const FAST_OFF = true;`). The older tests of the mechanics behind those switches (cups, energy,
   the glow list, the old score) keep guarding them: they load the module with the switches off through this helper.
   waterOn('sun-meter.js') -> the module's exports as they were before the switch; it throws when a switch moved, so a test can
   never pass by loading the wrong thing. tests/no-water-20261227.test.cjs guards what people get today (switches on). */
'use strict';
const Module = require('module'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
function source(file, names) {
    let src = fs.readFileSync(path.join(ROOT, file), 'utf8');
    for (const n of names || ['WATER_OFF']) {
        const re = new RegExp('\\b(const|var) ' + n + ' = true;');
        if (!re.test(src)) throw new Error(file + ': the ' + n + ' switch moved');
        src = src.replace(re, '$1 ' + n + ' = false;');
    }
    return src;
}
function waterOn(file, names) {
    const full = path.join(ROOT, file), m = new Module(full + '#water-on', module);
    m.filename = full; m.paths = Module._nodeModulePaths(path.dirname(full));
    m._compile(source(file, names), full);
    return m.exports;
}
module.exports = waterOn;
module.exports.source = source;

'use strict';
/* Dec 5 2026: iPhone-size picture of the Studio Misty call screen with Misty from Home (needs /tmp/mistysnap.json from misty-snap-probe.cjs). */
const fs = require('fs'), path = require('path');
const { chromium } = require(require('os').homedir() + '/.pw/node_modules/playwright');
const root = path.resolve(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'studio/knowledge.js'), 'utf8');
const a = src.indexOf("var s = D.createElement('style'); s.textContent = ") + "var s = D.createElement('style'); s.textContent = ".length;
const b = src.indexOf('D.head.appendChild(s)', a);
const css = eval(src.slice(a, b).replace(/;\s*$/, ''));
const snap = fs.existsSync('/tmp/mistysnap.json') ? fs.readFileSync('/tmp/mistysnap.json', 'utf8') : '';
const grab = (name) => { const i = src.indexOf('function ' + name + '('); let d = 0, j = src.indexOf('{', i); for (let k = j; k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } };
const page = `<!doctype html><html><head><meta name=viewport content="width=device-width,initial-scale=1"><link rel=stylesheet href="file://${root}/studio/kn-chat.css"><style>html,body{margin:0;height:100%;background:#000;color:#fff;font-family:-apple-system,system-ui,sans-serif}${css}</style></head>
<body><div id=knchat class=on style="position:fixed;inset:0"><div id=slot></div></div><script>
var D=document;try{localStorage.setItem('lowispike.mistysnap.v1',${JSON.stringify(snap)}||'{}')}catch(e){}
function avatar(){return '<span class="ak-orb"></span>'}
${grab('mistySnap')}
${grab('callArt')}
function show(state,cap){var art=callArt();D.getElementById('slot').innerHTML='<div class="kn-call '+state+'">'+art.bg+'<div style="display:flex;flex-direction:column;align-items:center"><div class="kn-cav" id="kncav">'+art.misty+'</div><div class="kn-cname" style="margin-top:18px;font-size:20px;font-weight:700">Misty \u00b7 '+(state==='speak'?'Speaking\u2026':'Listening\u2026')+'</div></div><div style="max-width:320px;text-align:center;opacity:.85;font-size:15px">'+cap+'</div><div style="display:flex;gap:40px"><button style="width:64px;height:64px;border-radius:50%;border:0;background:rgba(255,255,255,.16);color:#fff">Mute</button><button style="width:64px;height:64px;border-radius:50%;border:0;background:#e5484d;color:#fff">End</button></div></div>'}
</script></body></html>`;
fs.writeFileSync('/tmp/callshot.html', page);
(async () => {
  const br = await chromium.launch(); const P = await br.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
  P.on('pageerror', e => console.log('PAGEERR', e.message));
  await P.goto('file:///tmp/callshot.html');
  await P.evaluate(() => show('listen', 'Ask me anything about your Knowledge.')); await P.waitForTimeout(800);
  await P.screenshot({ path: '/tmp/call-listen.png' });
  await P.evaluate(() => show('speak', 'Founders who post daily grew fastest. Start with one clear hook.')); await P.waitForTimeout(300);
  await P.screenshot({ path: '/tmp/call-speak.png' });
  const r = await P.evaluate(() => { const c = D.getElementById('kncav').getBoundingClientRect(), s = D.querySelector('.kn-mart svg'); return { cav: [c.left, c.top, c.width], svg: s ? s.getBoundingClientRect().width : 0, art: !!D.querySelector('.kn-mart svg:not(.x)'), bg: !!(D.querySelector('.kn-cbg').style.backgroundImage) }; });
  console.log(JSON.stringify(r));
  await br.close();
})().catch(e => { console.error(e); process.exit(2); });

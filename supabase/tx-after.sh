#!/usr/bin/env bash
# 24 Dec 2026, one-off: the shape (key names and types only) of Linktree's own public company page, to fit the import parser.
curl -sS -m 20 -L -A "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" -o /tmp/p.html https://linktr.ee/linktree || true
node -e "
const h=require('fs').readFileSync('/tmp/p.html','utf8');const m=/<script id=\"__NEXT_DATA__\"[^>]*>([\s\S]*?)<\/script>/.exec(h);if(!m){console.log('SHAPE none');process.exit(0)}
let d;try{d=JSON.parse(m[1])}catch(e){console.log('SHAPE badjson');process.exit(0)}
const out=[];const walk=(o,p,dep)=>{if(dep>5||out.length>160)return;if(Array.isArray(o)){out.push(p+'[] n='+o.length);if(o.length)walk(o[0],p+'[0]',dep+1);return}if(o&&typeof o==='object'){for(const k of Object.keys(o).slice(0,40)){const v=o[k];if(v&&typeof v==='object')walk(v,p+'.'+k,dep+1);else out.push(p+'.'+k+':'+typeof v)}}};
walk(d.props&&d.props.pageProps,'pp',0);console.log('SHAPE '+out.join(' | ').slice(0,5200))" || true

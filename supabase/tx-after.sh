#!/usr/bin/env bash
# 24 Dec 2026, one-off: does the import parser read the two services' own public company pages? Prints counts only.
for u in https://linktr.ee/linktree https://beacons.ai/beacons; do
  curl -sS -m 20 -L -A "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1" -o /tmp/p.html -w "$u HTTP %{http_code} bytes %{size_download}\n" "$u" || true
  node -e "
const c=require('./supabase/page-import-core.probe.js'),fs=require('fs');const h=fs.readFileSync('/tmp/p.html','utf8');
const src=process.argv[1].includes('beacons')?'beacons':'linktree';let r;try{r=c.parse(h,src)}catch(e){r={err:String(e).slice(0,80)}}
console.log(JSON.stringify({src,nextData:/__NEXT_DATA__/.test(h),ok:r&&r.ok,why:r&&r.why,err:r&&r.err,links:r&&r.links&&r.links.length,social:r&&r.social&&r.social.length,bio:!!(r&&r.bio),name:!!(r&&r.name),hosts:r&&r.links?[...new Set(r.links.map(l=>{try{return new URL(l.u).host}catch(e){return '?'}}))].slice(0,12):[]}))" "$u" || true
done

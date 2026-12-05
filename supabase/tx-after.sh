#!/usr/bin/env bash
# 5 Dec 2026: build Misty's library index after the knowledge deploy, then print numbers only (this log is public: never text).
set -uo pipefail
REF=vnfwmifmsfecascwaody
TICK=$(python3 - <<'PY'
import json,os,urllib.request as u
r=u.Request('https://api.supabase.com/v1/projects/vnfwmifmsfecascwaody/database/query',data=json.dumps({'query':'select tick from public.tx_cfg where id=1'}).encode(),method='POST',headers={'Authorization':'Bearer '+os.environ['SUPABASE_ACCESS_TOKEN'],'Content-Type':'application/json'})
print(json.loads(u.urlopen(r).read())[0]['tick'])
PY
)
echo "::add-mask::$TICK"
call() { curl -sS -m 160 -X POST "https://$REF.supabase.co/functions/v1/knowledge" -H 'Content-Type: application/json' -H "x-tick: $TICK" -d "$1"; echo; }
sleep 20
for i in $(seq 1 14); do
  echo "== build $i"; o=$(call '{"action":"build","ms":110000,"max":40}'); echo "$o"
  echo "$o" | grep -q '"left":0' && break
  echo "$o" | grep -q '"stop":"limit"' && break
done
echo "== stats"; call '{"action":"stats","tokens":true}'
for q in "How many founders and how many apps are in my Knowledge?" "List all names, their apps and how much they make. Everyone." "Top 5 by revenue" "Which AI apps make over \$50K a month?" "What makes a strong hook?"; do
  echo "== selftest: $q"; call "{\"action\":\"selftest\",\"q\":\"$q\"}"
done
exit 0

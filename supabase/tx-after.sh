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
for i in $(seq 1 6); do echo "== embed $i"; call '{"action":"build","ms":40000,"max":4}'; done
echo "== stats"; call '{"action":"stats"}'
exit 0

#!/usr/bin/env bash
# 5 Dec 2026: numbers-only check of Misty's library index after a knowledge deploy (this log is public: never text).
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
echo "== selftest en"; call '{"action":"selftest","q":"How many founders and apps are saved in my knowledge?"}'
echo "== selftest count"; call '{"action":"selftest","q":"Wie viele Gründer und Apps sind in meinem Wissen?"}'
exit 0

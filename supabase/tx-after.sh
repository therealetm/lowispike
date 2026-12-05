#!/usr/bin/env bash
# 5 Dec 2026: checks knowledge-voice after deploy. Numbers and status codes only (public log).
set -uo pipefail
TICK=$(python3 - <<'PZ'
import json,os,urllib.request as u
r=u.Request('https://api.supabase.com/v1/projects/vnfwmifmsfecascwaody/database/query',data=json.dumps({'query':'select tick from public.tx_cfg where id=1'}).encode(),method='POST',headers={'Authorization':'Bearer '+os.environ['SUPABASE_ACCESS_TOKEN'],'Content-Type':'application/json'})
print(json.loads(u.urlopen(r).read())[0]['tick'])
PZ
)
F=https://vnfwmifmsfecascwaody.supabase.co/functions/v1/knowledge-voice; K=sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd
sleep 8
echo "== signed out note (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"note","text":"hi"}'
echo "== signed out hear (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"hear","audio":"AAAA"}'
echo "== selftest wrong tick (want 403)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H 'Content-Type: application/json' -H 'x-tick: nope' -d '{"action":"selftest"}'
echo "== selftest"; curl -sS --max-time 150 -X POST $F -H 'Content-Type: application/json' -H "x-tick: $TICK" -d '{"action":"selftest"}'; echo

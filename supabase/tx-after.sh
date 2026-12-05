#!/usr/bin/env bash
# 5 Dec 2026: checks the knowledge function after it is deployed. Prints numbers and status codes only (public log).
set -uo pipefail
TICK=$(python3 - <<'PY'
import json,os,urllib.request as u
r=u.Request('https://api.supabase.com/v1/projects/vnfwmifmsfecascwaody/database/query',data=json.dumps({'query':'select tick from public.tx_cfg where id=1'}).encode(),method='POST',headers={'Authorization':'Bearer '+os.environ['SUPABASE_ACCESS_TOKEN'],'Content-Type':'application/json'})
print(json.loads(u.urlopen(r).read())[0]['tick'])
PY
)
F=https://vnfwmifmsfecascwaody.supabase.co/functions/v1/knowledge; K=sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd
sleep 8
echo "== signed out: list"; curl -sS -o /tmp/l.json -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"list"}'
python3 -c "import json;j=json.load(open('/tmp/l.json'));print('ok',j.get('ok'),'level',j.get('level'),'tx',len(j.get('tx',[])),'pdf',len(j.get('pdf',[])),'textInList',any('text' in x for x in j.get('tx',[])+j.get('pdf',[])))"
echo "== signed out: ask (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"ask","q":"hooks"}'
echo "== signed out: text (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"text","id":"tx:00000000-0000-0000-0000-000000000000"}'
echo "== signed out: upload (want 403)"; printf '%%PDF-1.4 x' > /tmp/x.pdf; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -F file=@/tmp/x.pdf -F text=x
echo "== selftest wrong tick (want 403)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H 'Content-Type: application/json' -H 'x-tick: nope' -d '{"action":"selftest"}'
for q in "What makes a strong hook in the first seconds?" "Wie baue ich ein gutes Video-Skript auf?"; do
  echo "== selftest answer"; curl -sS --max-time 120 -X POST $F -H 'Content-Type: application/json' -H "x-tick: $TICK" -d "{\"action\":\"selftest\",\"q\":\"$q\"}"; echo
done

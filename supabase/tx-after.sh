F=https://vnfwmifmsfecascwaody.supabase.co/functions/v1/knowledge-voice; K=sb_publishable_iVA3wCYxzfWu2q8SSgieWw_adXbx4Qd
# 5 Dec 2026: checks knowledge-voice after deploy. Numbers and status codes only (public log).
echo "== signed out note (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"note","text":"hi"}'
echo "== signed out hear (want 401)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H "apikey: $K" -H "Authorization: Bearer $K" -H 'Content-Type: application/json' -d '{"action":"hear","audio":"AAAA"}'
echo "== selftest wrong tick (want 403)"; curl -sS -o /dev/null -w '%{http_code}\n' -X POST $F -H 'Content-Type: application/json' -H 'x-tick: nope' -d '{"action":"selftest"}'
echo "== selftest"; curl -sS --max-time 150 -X POST $F -H 'Content-Type: application/json' -H "x-tick: $TICK" -d '{"action":"selftest"}'; echo

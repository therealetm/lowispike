#!/usr/bin/env bash
# Transcribe server deploy (run by .github/workflows/tx-deploy.yml on pushes to branch tx-deploy).
# Applies the SQL files listed in supabase/tx-sql.txt, deploys the functions in supabase/tx-functions.txt (verify_jwt off: they check
# the caller themselves) and deletes the ones in supabase/tx-delete.txt. Every .ts file of a function's folder is sent (9 Dec 2026: n1-push has five). Token: Actions secret SUPABASE_ACCESS_TOKEN.
set -uo pipefail
REF=vnfwmifmsfecascwaody; T="$SUPABASE_ACCESS_TOKEN"; rc=0
for f in $(cat supabase/tx-sql.txt 2>/dev/null); do
  echo "== sql $f"
  python3 - "$f" <<'PY' || rc=1
import json,os,sys,urllib.request as u
q=open(sys.argv[1]).read()
r=u.Request('https://api.supabase.com/v1/projects/vnfwmifmsfecascwaody/database/query',data=json.dumps({'query':q}).encode(),method='POST',headers={'Authorization':'Bearer '+os.environ['SUPABASE_ACCESS_TOKEN'],'Content-Type':'application/json'})
print(u.urlopen(r).read().decode()[:3000])
PY
done
for fn in $(cat supabase/tx-functions.txt 2>/dev/null); do
  echo "== deploy $fn"
  (cd supabase/functions/$fn && curl -sS -w ' HTTP %{http_code}\n' -X POST "https://api.supabase.com/v1/projects/$REF/functions/deploy?slug=$fn" -H "Authorization: Bearer $T" -F "metadata={\"entrypoint_path\":\"index.ts\",\"name\":\"$fn\",\"verify_jwt\":false};type=application/json" $(for x in *.ts; do printf -- "-F file=@%s " "$x"; done) | tee /tmp/o.txt; grep -q 'HTTP 20' /tmp/o.txt) || rc=1
done
for fn in $(cat supabase/tx-delete.txt 2>/dev/null); do echo "== delete $fn"; curl -sS -w ' HTTP %{http_code}\n' -X DELETE "https://api.supabase.com/v1/projects/$REF/functions/$fn" -H "Authorization: Bearer $T"; done
if [ -f supabase/tx-after.sh ]; then echo "== after"; bash supabase/tx-after.sh || rc=1; fi
# 11 Dec 2026: after deploying dl, ask it whether this server can reach each site (links in supabase/tx-probe.txt; prints sizes and HTTP codes only).
if [ -s supabase/tx-probe.txt ]; then
  PRB=$(python3 -c "import secrets;print(secrets.token_hex(20))")
  curl -sS -o /dev/null -w ' secret HTTP %{http_code}\n' -X POST "https://api.supabase.com/v1/projects/$REF/secrets" -H "Authorization: Bearer $T" -H 'Content-Type: application/json' -d "[{\"name\":\"DL_PROBE\",\"value\":\"$PRB\"}]"
  sleep 30
  while read -r L; do [ -n "$L" ] || continue; echo "== probe $L"; curl -sS -m 90 -X POST "https://$REF.supabase.co/functions/v1/dl" -H "x-probe: $PRB" -H 'Content-Type: application/json' -d "{\"action\":\"probe\",\"u\":\"$L\"}"; echo; done < supabase/tx-probe.txt
fi
exit $rc

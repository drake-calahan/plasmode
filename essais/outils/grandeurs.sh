# J2-51, passage d'arène (décision 90 g ; § 7.7, tâche 6) : tools/grandeurs.mjs --comparer sur les graines A à B des
# 4 lieux (écarts observer ↔ monde aux ancrages des chroniques), en 4 processus ; une ligne par lieu et graine.
A=$1; B=$2; pids=""
nproc; uptime
for L in eveil detour contact lampe; do
  ( for g in $(seq $A $B); do node tools/grandeurs.mjs --lieu $L --graine $g --comparer | node -e '
      const d = JSON.parse(require("fs").readFileSync(0, "utf8"));
      const e = d.ancrages.flatMap(a => a.ecarts.map(x => ({ tic: a.tic, ...x })));
      console.log(JSON.stringify({ critere: "J2-51", lieu: d.lieu, graine: d.graine, ancrages: d.ancrages.map(a => a.tic), ecarts: e.length, liste: e.slice(0, 40) }));'
    done > out/c-J2-51-$L.jsonl 2> out/l-$L.log ) & pids="$pids $!"
done
code=0; for p in $pids; do wait $p || code=1; done
uptime
cat out/c-*.jsonl | node -e 'const L=require("fs").readFileSync(0,"utf8").split("\n").filter(Boolean).map(JSON.parse); console.log(JSON.stringify({ tache: "J2-51", parties: L.length, ecarts: L.reduce((a,l)=>a+l.ecarts,0), commit: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID }))' | tee out/resume.txt
cat out/l-*.log | tail -5
exit $code

# Les campagnes des graines A à B (tools/journaux-j2.mjs --campagne : Éveil puis Le détour, Premier contact et La lampe
# par leurs Scriptés, jusqu'à la première défaite), en 4 processus ; une ligne par lieu joué dans out/c-campagnes-g.jsonl.
set -e
A=${1:-1}; B=${2:-10}
nproc; uptime
for g in $(seq $A $B); do
  ( node tools/journaux-j2.mjs --campagne --graine $g --sortie out/campagne-$g.json > out/l-campagne-$g.log 2>&1
    node -e '
const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
for (const b of d.lieux) console.log(JSON.stringify({ campagne: d.campagne, lieu: b.lieu, graine: b.graine, issue: b.issue, ticGagne: b.ticGagne, duree: b.duree, empreinteFin: b.empreinteFin }));
' out/campagne-$g.json > out/c-campagnes-$g.jsonl ) &
  while [ $(jobs -rp | wc -l) -ge 4 ]; do sleep 1; done
done
code=0; for p in $(jobs -p); do wait $p || code=1; done
uptime
cat out/c-campagnes-*.jsonl | node -e 'const L=require("fs").readFileSync(0,"utf8").split("\n").filter(Boolean).map(JSON.parse);console.log(JSON.stringify({tache:process.argv[1],lieux:L.length,lampesGagnees:L.filter(l=>l.lieu==="lampe"&&l.issue.etat==="gagne").map(l=>l.campagne),commit:process.env.GITHUB_SHA??null}))' "campagnes $A-$B code=$code" | tee out/resume.txt
exit $code

# Une tâche d'essai : la campagne de la graine GRAINE (3 par défaut ; décision 89 g du J2) jouée par les Scriptés sous les
# patchs de patch-lampe3.py ; une ligne par lieu dans out/resume.txt (« <essai> {json} »).
set -e
python3 essais/outils/patch-lampe3.py src
node tools/journaux-j2.mjs --campagne --graine ${GRAINE:-3} --sortie out/campagne.json > out/l-campagne.log 2>&1
node -e '
const d = JSON.parse(require("fs").readFileSync("out/campagne.json", "utf8"));
for (const b of d.lieux) console.log(process.argv[1] + " " + JSON.stringify({ campagne: d.campagne, lieu: b.lieu, graine: b.graine, issue: b.issue, tg: b.ticGagne, duree: b.duree }));
' "$1" > out/resume.txt

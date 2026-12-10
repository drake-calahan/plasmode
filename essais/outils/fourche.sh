# J2-35, test de fourche (décision 90 g ; § 7.7, tâche 9) : graines [A, B] d'un lieu, une graine par processus, 4 à la
# fois (les 4 vCPU de la tâche) ; relevés dans out/c-*.jsonl (lignes base et decision de tools/fourche.mjs).
#   bash essais/outils/fourche.sh LIEU A B
L=$1; A=$2; B=$3; pids=""
nproc; uptime
for g in $(seq $A $B); do
  node tools/fourche.mjs --lieu $L --graines $g-$g --sortie out/c-J2-35-$L-$g.jsonl > out/l-$g.log 2>&1 & pids="$pids $!"
done
code=0; for p in $pids; do wait $p || code=1; done
uptime
cat out/c-*.jsonl | node essais/outils/resume.cjs "J2-35 $L fourche $A-$B code=$code" | tee out/resume.txt
for f in out/l-*.log; do tail -2 "$f"; done
exit $code

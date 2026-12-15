# Une tâche des batteries du J2 (décision 90 g) : une tranche de graines [A, B] d'un critère (lieu × variante), jouée par
# tools/arene.mjs en 4 processus (les 4 vCPU de la tâche) ; relevés dans out/c-*.jsonl, résumé dans out/resume.txt.
#   bash essais/outils/tranche.sh CRITERE LIEU VARIANTE A B
C=$1; L=$2; V=$3; A=$4; B=$5; n=$(( (B - A + 4) / 4 )); pids=""
nproc; uptime
for k in 0 1 2 3; do x=$((A + k * n)); y=$((x + n - 1)); [ $y -gt $B ] && y=$B; [ $x -gt $B ] && continue
  node tools/arene.mjs --critere $C --lieu $L --variante $V --graines $x-$y --sortie out/c-$C-$L-$V-$x-$y.jsonl > out/l-$x-$y.log 2>&1 & pids="$pids $!"
done
code=0; for p in $pids; do wait $p || code=1; done
uptime
cat out/c-*.jsonl | node essais/outils/resume.cjs "$C $L $V $A-$B code=$code" | tee out/resume.txt
for f in out/l-*.log; do tail -3 "$f" | grep -v '"resume"' ; done
exit $code

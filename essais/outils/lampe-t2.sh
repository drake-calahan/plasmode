# Une tâche de la tâche T2 : la variante VARIANTE de tools/verif-lampe.mjs sur les graines GRAINES (1-100 par défaut) en 4
# tranches parallèles ; chaque ligne réduite (reduire-t2.cjs, les champs du verdict) dans out/c-lampe-<variante>-a-b.jsonl,
# le résumé dans out/resume.txt.
set -e
python3 essais/outils/patch-t2.py src
V=${VARIANTE:-complet}; G=${GRAINES:-1-100}; a=${G%-*}; b=${G#*-}; n=$(( (b - a + 4) / 4 ))
nproc; uptime
for k in 0 1 2 3; do x=$((a + k * n)); y=$((x + n - 1)); [ $y -gt $b ] && y=$b; [ $x -gt $b ] && continue
  node tools/verif-lampe.mjs --variante $V --graines $x-$y --sortie out/brut-$x-$y.jsonl > out/l-$x-$y.log 2>&1 &
done; code=0; for p in $(jobs -p); do wait $p || code=1; done
uptime
for f in out/brut-*.jsonl; do r=${f#out/brut-}; node essais/outils/reduire-t2.cjs < "$f" > "out/c-lampe-$V-$r"; done
cat out/c-lampe-*.jsonl | node essais/outils/resume.cjs "lampe $V $G code=$code" | tee out/resume.txt
exit $code

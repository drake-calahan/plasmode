# Une tâche d'essai de La lampe : patchs (variables d'environnement, voir patch-lampe.py), puis le Scripté complet sur les
# graines GRAINES (1-40 par défaut) en 4 tranches, durée DUREE (600 par défaut) ; relevés dans out/.
set -e
python3 essais/outils/patch-lampe.py src
G=${GRAINES:-1-40}; a=${G%-*}; b=${G#*-}; n=$(( (b - a + 4) / 4 ))
for k in 0 1 2 3; do x=$((a + k * n)); y=$((x + n - 1)); [ $y -gt $b ] && y=$b; [ $x -gt $b ] && continue
  node tools/verif-lampe.mjs --variante ${VARIANTE:-complet} --graines $x-$y --duree-lampe ${DUREE:-600} --sortie out/c-$x-$y.jsonl > out/l-$x-$y.log 2>&1 &
done; wait
cat out/c-*.jsonl | node essais/outils/resume-lampe.cjs "$1" | tee out/resume.txt

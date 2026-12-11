# Une tâche d'essai de La lampe (passe de conception de l'acte I ; branche essais/lampe-3) : patchs par variables
# d'environnement (essais/outils/patch-lampe3.py), puis la variante VARIANTE de tools/verif-lampe.mjs sur les graines
# GRAINES (1-20 par défaut) en 4 tranches parallèles ; une ligne réduite par partie dans out/resume.txt (« <essai> {json} »).
set -e
python3 essais/outils/patch-lampe3.py src
G=${GRAINES:-1-20}; a=${G%-*}; b=${G#*-}; n=$(( (b - a + 4) / 4 ))
for k in 0 1 2 3; do x=$((a + k * n)); y=$((x + n - 1)); [ $y -gt $b ] && y=$b; [ $x -gt $b ] && continue
  node tools/verif-lampe.mjs --variante ${VARIANTE:-complet} --graines $x-$y --sortie out/c-$x-$y.jsonl > out/l-$x-$y.log 2>&1 &
done; wait
cat out/c-*.jsonl | node essais/outils/reduire-lampe3.cjs "$1" > out/resume.txt

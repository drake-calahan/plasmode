# n2v4-E4-verif-lampe (nuit 2, vague 4 : repli Trésor, jetons de départ 3 ; décision 28 d : La lampe rejoue la condition de
# nécessité et « Quand avancer » sur les 20 graines de vérification, et ici les sept variantes du verdict)
export ESSAI_JETONS_DEPART=3
nproc; uptime; code=0
for v in complet force0 prive ruee; do node tools/verif-lampe.mjs --variante $v --graines 1-20 --essai jetons3 --sortie out/c-verif-$v.jsonl > out/l-$v.log 2>&1 & done; wait
for v in sansParade avance0 avance5400; do node tools/verif-lampe.mjs --variante $v --graines 1-20 --essai jetons3 --sortie out/c-verif-$v.jsonl > out/l-$v.log 2>&1 & done; wait
uptime
cat out/c-verif-*.jsonl > out/tout.jsonl
node tools/verif-lampe.mjs --verdict out/tout.jsonl > out/resume.txt 2>&1 || code=1
cat out/resume.txt; for f in out/l-*.log; do tail -2 "$f"; done
exit $code

# J2-38, Scripté, eveil, graines 1 à 10 (décision 62 d : relivraison)
nproc; uptime
node essais/outils/eveil-t2.mjs 1 10 > out/c-J2-38-eveil-scripte-1-10.jsonl; code=$?
uptime
cat out/c-J2-38-eveil-scripte-1-10.jsonl | node essais/outils/resume.cjs "J2-38 eveil scripte 1-10 code=$code" | tee out/resume.txt
exit $code

# n2v2-J2-07-detour (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-07 detour avec 1 20 || code=1
bash essais/outils/tranche.sh J2-07 detour sans 1 20 || code=1
exit $code

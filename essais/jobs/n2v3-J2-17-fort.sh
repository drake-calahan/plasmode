# n2v3-J2-17-fort (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-17 reference fort 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference fortCoupes 1 20 || code=1
exit $code

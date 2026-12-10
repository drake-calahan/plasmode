# n2v2-J2-26-lampe-cran (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-26 lampe cran1 1 20 || code=1
bash essais/outils/tranche.sh J2-26 lampe cran2 1 20 || code=1
bash essais/outils/tranche.sh J2-26 lampe cran4 1 20 || code=1
exit $code

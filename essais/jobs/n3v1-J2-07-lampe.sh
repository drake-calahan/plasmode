# n3v1-J2-07-lampe (nuit 3 : décision 91 b, passe de l expert ; tranches de tools/arene.mjs, 4 processus par tranche)
code=0
bash essais/outils/tranche.sh J2-07 lampe avec 1 20 || code=1
bash essais/outils/tranche.sh J2-07 lampe sans 1 20 || code=1
exit $code

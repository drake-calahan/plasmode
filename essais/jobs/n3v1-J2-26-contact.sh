# n3v1-J2-26-contact (nuit 3 : décision 91 b, passe de l expert ; tranches de tools/arene.mjs, 4 processus par tranche)
code=0
bash essais/outils/tranche.sh J2-26 contact cran1 1 20 || code=1
bash essais/outils/tranche.sh J2-26 contact cran2 1 20 || code=1
bash essais/outils/tranche.sh J2-26 contact cran4 1 20 || code=1
exit $code

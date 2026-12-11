# n3v1-J2-80-detour (nuit 3 : décision 91 b, passe de l expert ; tranches de tools/arene.mjs, 4 processus par tranche)
code=0
bash essais/outils/tranche.sh J2-80 detour inerte 1 20 || code=1
bash essais/outils/tranche.sh J2-80 detour aleatoire 1 20 || code=1
bash essais/outils/tranche.sh J2-80 detour naif 1 20 || code=1
bash essais/outils/tranche.sh J2-80 detour scripte 1 20 || code=1
exit $code

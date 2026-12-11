# n3v1-J2-17-calme (nuit 3 : décision 91 b, passe de l expert ; tranches de tools/arene.mjs, 4 processus par tranche)
code=0
bash essais/outils/tranche.sh J2-17 reference calme 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference calmeCoupes 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference calme3000 1 20 || code=1
exit $code

# n2v3-J2-27-reference (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-27 reference sauvage 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference maillee 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference fidele 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference tranchante 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference tachycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference bradycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference arythmie 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference filamenteuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference nappe 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference eclaireuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference fermentation 1 20 || code=1
bash essais/outils/tranche.sh J2-27 reference charognard 1 20 || code=1
exit $code

# n2v3-J2-27-contact (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-27 contact sauvage 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact maillee 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact fidele 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact tranchante 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact tachycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact bradycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact arythmie 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact filamenteuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact nappe 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact eclaireuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact fermentation 1 20 || code=1
bash essais/outils/tranche.sh J2-27 contact charognard 1 20 || code=1
exit $code

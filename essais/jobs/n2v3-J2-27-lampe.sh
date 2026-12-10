# n2v3-J2-27-lampe (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-27 lampe sauvage 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe maillee 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe fidele 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe tranchante 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe tachycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe bradycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe arythmie 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe filamenteuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe nappe 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe eclaireuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe fermentation 1 20 || code=1
bash essais/outils/tranche.sh J2-27 lampe charognard 1 20 || code=1
exit $code

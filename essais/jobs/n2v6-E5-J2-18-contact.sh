# n2v6-E5-J2-18-contact (nuit 2, vague 6 : repli Trésor, pas 2 en essai : plafond de l acte I 120 S, avec les jetons de départ 3 du pas 1 ; décision 90 g)
export ESSAI_JETONS_DEPART=3
export ESSAI_PLAFOND_ACTE_I=120
code=0
bash essais/outils/tranche.sh J2-18 contact expert 1 100 || code=1
exit $code

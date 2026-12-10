# n2v4-E4-J2-18-contact (nuit 2, vague 4 : repli du § 2.4 en essai, ESSAI_JETONS_DEPART=3 ; décision 90 g)
export ESSAI_JETONS_DEPART=3
code=0
bash essais/outils/tranche.sh J2-18 contact expert 1 100 || code=1
exit $code

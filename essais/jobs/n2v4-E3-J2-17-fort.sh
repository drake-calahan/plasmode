# n2v4-E3-J2-17-fort (nuit 2, vague 4 : repli du § 2.4 en essai, ESSAI_REPLIS=echangeTournant,veines ; décision 90 g)
export ESSAI_REPLIS=echangeTournant,veines
code=0
bash essais/outils/tranche.sh J2-17 reference fort 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference fortCoupes 1 20 || code=1
exit $code

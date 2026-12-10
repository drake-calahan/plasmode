# n2v4-E3-J2-17-calme (nuit 2, vague 4 : repli du § 2.4 en essai, ESSAI_REPLIS=echangeTournant,veines ; décision 90 g)
export ESSAI_REPLIS=echangeTournant,veines
code=0
bash essais/outils/tranche.sh J2-17 reference calme 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference calmeCoupes 1 20 || code=1
bash essais/outils/tranche.sh J2-17 reference calme3000 1 20 || code=1
exit $code

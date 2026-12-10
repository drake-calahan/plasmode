# n2v3-J2-27-detour (nuit 2 : tranches de tools/arene.mjs, 4 processus par tranche ; décision 90 g)
code=0
bash essais/outils/tranche.sh J2-27 detour sauvage 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour maillee 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour fidele 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour tranchante 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour tachycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour bradycarde 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour arythmie 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour filamenteuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour nappe 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour eclaireuse 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour fermentation 1 20 || code=1
bash essais/outils/tranche.sh J2-27 detour charognard 1 20 || code=1
exit $code

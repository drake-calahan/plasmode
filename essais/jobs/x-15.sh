export PLACES='{"0":{"parCellule":85},"1":{"parCellule":85},"2":{"parCellule":85},"relier":1,"eveil":1,"jetons":3,"miens":4,"examen":5400,"annonce":1,"raidParable":1}'
bash essais/outils/par4.sh c-scripte 3801 3840 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t34.mjs G-G --joueurs scripte --regles course --jeux sud-phrase-relais-t78-d30-l70-pare-coud-fuit-juste-s90
bash essais/outils/par4.sh c-attend 3801 3840 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t34.mjs G-G --joueurs attend --regles course --jeux complet

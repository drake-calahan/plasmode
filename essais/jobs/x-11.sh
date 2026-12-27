export PLACES='{"1":{"parCellule":85},"2":{"parCellule":85},"4":{"x":104},"elle":{"x":104,"y":57}}'
export ELLE=1
bash essais/outils/par4.sh place-c2 3801 3812 node --import ./tools/sondes/rustines-t34.mjs tools/sondes/carmin-t34.mjs G-G --joueurs ecran,scripte --regles course --jeux phrase-relais-t78-d30

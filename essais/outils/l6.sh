# le lieu à l'essai, sur la règle de COMMIT et l'écran de T2b-6 (essais/surcouche/src) : bash essais/outils/l6.sh COMMIT NOM PLAN A B "2.parCellule=40,…"   (mes joueurs, 4 processus)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/surcouche/src/. /tmp/autre/src/
cp tools/sondes/plans-contact.mjs tools/sondes/suivre-ecran.mjs tools/sondes/ouvertures-196.mjs /tmp/autre/tools/sondes/
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/ouvertures-196.mjs --ouverture sans --plans $P --graines $g --lieu "$6" --nom "+$N" || echo "@echec $g"; done > "out/c-ouv-l6+$N-$P-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

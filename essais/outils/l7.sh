# le lieu de 202 et 207, posé dans contact.json de la copie : bash essais/outils/l7.sh COMMIT NOM PLAN A B "2.parCellule=40,…"   (4 processus) ; ordres : le joueur du dépôt (plans-contact.mjs), les autres : les miens (ouvertures-207.mjs)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/; node /tmp/autre/tools/sondes/poser-lieu.mjs "$6" || exit 1
if [ "$P" = ordres ]; then Q="plans-contact.mjs --plans ordres"; else Q="ouvertures-207.mjs --ouverture sans --nom +$N --plans $P"; fi
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/$Q --graines $g | grep -v '"resume"' || echo "@echec $g"; done > "out/c-ouv-l7+$N-$P-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

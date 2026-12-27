# un plan et le lecteur qui recoud (décision 249 b) : bash essais/outils/r249.sh COMMIT NOM PLAN A B [--sans]   (4 processus)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/recoudre-249.mjs --plans $P --graines $g $6 || echo "@echec $g"; done > "out/c-r249+$N-$P-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-r249*.jsonl; wc -l out/c-r249*.jsonl

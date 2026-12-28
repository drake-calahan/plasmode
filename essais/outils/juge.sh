# le juge de la carte de fin (verite-194.mjs) : bash essais/outils/juge.sh COMMIT NOM PLANS A B   (4 processus, une ligne par partie dans out/c-juge-NOM-k.jsonl)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/verite-194.mjs --plans $P --graines $g || echo "@echec $g"; done > "out/c-juge-$N-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

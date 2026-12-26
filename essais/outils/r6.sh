# lot T2b-6 : bash essais/outils/r6.sh COMMIT NOM A B SONDE [options…] : une sonde du lot, sur le jeu de COMMIT, une graine à la fois, 4 processus.
# SURCOUCHE=1 : les fichiers de essais/surcouche par-dessus (le lot réuni à ce commit). Sortie : out/c-ouv-r6+NOM-k.jsonl
C=$1; N=$2; A=$3; B=$4; Q=$5; shift 5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
[ -n "$SURCOUCHE" ] && cp -r "essais/${SURCOUCHE/#1/surcouche}/." /tmp/autre/
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/$Q --graines $g "$@" | grep -v '"resume"' || echo "@echec $g"; done > "out/c-ouv-r6+$N-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

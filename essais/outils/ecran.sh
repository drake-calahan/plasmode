# bash essais/outils/ecran.sh COMMIT LIEU A B : l'automate à l'écran (tools/arene-ecran.mjs), une graine à la fois, 4 processus. Sortie : out/c-ecran-LIEU-k.jsonl
C=$1; L=$2; A=$3; B=$4
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/arene-ecran.mjs --critere 36 --lieu $L --graines $g-$g --sortie out/c-ecran-$L-$k.jsonl > /dev/null || echo "@echec $g"; done ) & done; wait; wc -l out/c-*.jsonl; tail -n 2 out/c-*.jsonl | cut -c1-300

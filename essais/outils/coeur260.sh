# la sonde du cœur d'Azur (260 a, 4) : bash essais/outils/coeur260.sh COMMIT SONDE NOM PLAN A B ; la sonde vient du commit SONDE (4 processus)
C=$1; D=$2; N=$3; P=$4; A=$5; B=$6
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
git fetch -q --depth 1 origin $D && git show FETCH_HEAD:tools/sondes/coeur-azur-260.mjs > /tmp/autre/tools/sondes/coeur-azur-260.mjs || exit 1
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node /tmp/autre/tools/sondes/coeur-azur-260.mjs $P $g-$g 20 || echo "@echec $g"; done > "out/c-coeur+$N-$P-$k.jsonl" 2> "out/err-$k.log" ) & done; wait; head -5 out/err-*.log; wc -l out/c-*.jsonl

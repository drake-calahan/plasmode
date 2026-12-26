# une tranche de la table 196 : bash essais/outils/ouv.sh OUVERTURE PLAN A B  (4 processus ; ENV : LIEU, un JSON de champs du lieu)
O=$1; P=$2; A=$3; B=$4; pids=""; code=0
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do node tools/sondes/ouvertures-196.mjs --ouverture $O --plans $P --graines $g || echo "@echec $g"; done > out/c-ouv-$O-$P-$k.jsonl ) & pids="$pids $!"; done
for p in $pids; do wait $p || code=1; done
grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl; exit $code

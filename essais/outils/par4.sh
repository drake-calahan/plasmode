# par4.sh <nom> <a> <b> <commande…> : la commande, une graine à la fois (« G » y vaut la graine), quatre processus ; out/c-<nom>-<k>.jsonl
N=$1; A=$2; B=$3; shift 3
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do "${@//G/$g}" 2>> out/err-$N.txt | grep '^{' || echo "{\"echec\":$g,\"nom\":\"$N\"}"; done > "out/c-$N-$k.jsonl" ) & done; wait; tail -5 out/err-$N.txt

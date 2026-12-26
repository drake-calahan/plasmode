# bash essais/outils/duree.sh NOM PLAN A B LIEU : tools/sondes/duree-207.mjs, 4 processus
for k in 0 1 2 3; do ( for g in $(seq $(($3 + k)) 4 $4); do node tools/sondes/duree-207.mjs --plans $2 --graines $g --lieu "$5" || echo "@echec $g"; done > out/c-duree-$1-$2-$k.jsonl ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

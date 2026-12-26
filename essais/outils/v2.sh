# bash essais/outils/v2.sh COMMIT PLAN A B : le plan PLAN de la sonde du dépôt à un autre commit, au lieu de ce commit
git fetch -q --depth 1 origin $1 && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
for k in 0 1 2 3; do ( for g in $(seq $(($3 + k)) 4 $4); do node /tmp/autre/tools/sondes/plans-contact.mjs --plans $2 --graines $g | grep -v '"resume"' || echo "@echec $g"; done > out/c-autre-${1:0:8}-$2-$k.jsonl ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

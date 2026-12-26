# lot T2b-6 : bash essais/outils/t6.sh COMMIT NOM plan PLAN A B | conseils LIEU A B | suivre LIEU A B : mes sondes sur le jeu d'un autre commit (4 processus)
C=$1; N=$2; Q=$3; P=$4; A=$5; B=$6
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp tools/sondes/plans-contact.mjs tools/sondes/suivre-ecran.mjs tools/sondes/ouvertures-196.mjs tools/sondes/conseils-209.mjs tools/sondes/serie-209.mjs /tmp/autre/tools/sondes/; S=/tmp/autre/tools/sondes
[ -n "$7" ] && cp essais/variantes/$7.js /tmp/autre/src/interface/propositions.js && N=$N$7
for k in 0 1 2 3; do ( for g in $(seq $((A + k)) 4 $B); do case $Q in
  plan) node $S/ouvertures-196.mjs --ouverture sans --plans $P --graines $g --nom "+$N";;
  conseils) node $S/conseils-209.mjs --lieu $P --graines $g;;
  fige) node $S/conseils-209.mjs --lieu $P --graines $g --fige;;
  serie) node $S/serie-209.mjs $P $g;;
  suivre) node $S/suivre-ecran.mjs --lieu $P --graines $g $SUIVRE | grep -v '"resume"';;
esac || echo "@echec $g"; done > "out/c-ouv-$Q+$N-$P$SUIVRE-$k.jsonl" ) & done; wait; grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

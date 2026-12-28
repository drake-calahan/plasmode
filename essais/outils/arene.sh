# (T2b-28) le Scripté à l'écran, avec la règle et sans elle : bash essais/outils/arene.sh COMMIT A B
C=$1; git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
for k in 0 1 2 3; do (node essais/eteint/arene-278.mjs /tmp/autre $(($2 + k)) $3 4 ap; node --import=/tmp/autre/tests/aides/attente-avant-278.mjs essais/eteint/arene-278.mjs /tmp/autre $(($2 + k)) $3 4 av) > out/c-arene-$2-$k.jsonl & done; wait; wc -l out/c-*.jsonl

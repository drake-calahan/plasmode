# (T2b-28, 273 d) les Appels qui s'éteignent et ce que l'écran disait : bash essais/outils/eteint.sh COMMIT NOM PLAN A B (4 processus)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/; node /tmp/autre/tools/sondes/poser-lieu.mjs "" || exit 1
for k in 0 1 2 3; do node essais/eteint/eteint-273.mjs /tmp/autre $P $((A + k))-$B 4 > "out/c-eteint-$N-$P-$k.jsonl" & done; wait; wc -l out/c-*.jsonl

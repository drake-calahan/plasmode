# (T2b-30, 275 g) bash essais/outils/vises.sh COMMIT NOM LIEU A B [droit] : ce que quelque chose tient meurt à l'instant même, quelle étape lève une erreur ? (4 processus)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/; node /tmp/autre/tools/sondes/poser-lieu.mjs "" || exit 1
for k in 0 1 2 3; do node essais/morts/vises.mjs /tmp/autre $P $((A + k))-$B 4 $6 > "out/c-vises-$N-${P/:/_}-$k.jsonl" 2>out/err-$k.txt & done; wait; head -c 600 out/err-*.txt; wc -l out/c-*.jsonl

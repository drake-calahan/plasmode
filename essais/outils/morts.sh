# (T2b-23, les erreurs du même genre) bash essais/outils/morts.sh COMMIT NOM LIEU A B : des morts au hasard, quelle étape lève une erreur ? (4 processus)
C=$1; N=$2; P=$3; A=$4; B=$5
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r essais/lieu/. /tmp/autre/; node /tmp/autre/tools/sondes/poser-lieu.mjs "" || exit 1
for k in 0 1 2 3; do node essais/morts/morts.mjs /tmp/autre $P $((A + k))-$B 4 > "out/c-morts-$N-${P/:/_}-$k.jsonl" 2>out/err-$k.txt & done; wait; head -c 600 out/err-*.txt; wc -l out/c-*.jsonl

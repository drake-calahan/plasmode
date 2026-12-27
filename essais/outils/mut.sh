# bash essais/outils/mut.sh COMMIT FICHIER K N : la part K sur N des mutations d'un fichier, 4 copies à la fois. Sortie : out/c-mut-K-k.jsonl
C=$1; F=$2; K=$3; N=$4
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
IDS=$(node /tmp/autre/tools/sondes/$F /tmp/autre --verifier | grep -oE '^[A-Z]+[0-9]+[a-z]? ' | tr -d ' ' | awk "NR % $N == $K"); echo $IDS
for k in 0 1 2 3; do ( cp -r /tmp/autre /tmp/mut$k; L=$(echo "$IDS" | awk "NR % 4 == $k" | paste -sd,); [ -n "$L" ] && node /tmp/autre/tools/sondes/$F /tmp/mut$k --json --seules=$L > out/c-mut-$K-$k.jsonl ) & done; wait; wc -l out/c-*.jsonl

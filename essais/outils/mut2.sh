# bash essais/outils/mut2.sh COMMIT FICHIER NOM IDS : ces mutations d'un fichier, 4 copies à la fois ; SURCOUCHE : dossiers de essais/ posés par-dessus. Sortie : out/c-mut-NOM-k.jsonl
C=$1; F=$2; N=$3; IDS=$(echo $4 | tr ',' '\n')
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
for s in $SURCOUCHE; do cp -r "essais/$s/." /tmp/autre/; done
for k in 0 1 2 3; do ( cp -r /tmp/autre /tmp/mut$k; L=$(echo "$IDS" | awk "NR % 4 == $k" | paste -sd,); [ -n "$L" ] && node /tmp/autre/tools/sondes/$F /tmp/mut$k --json --seules=$L > out/c-mut-$N-$k.jsonl ) & done; wait; wc -l out/c-*.jsonl

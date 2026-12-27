# bash essais/outils/mut3.sh COMMIT NOM "table:ids table:ids …" : des mutations de plusieurs tables, une à la fois. Sortie : out/c-mut-NOM.jsonl
C=$1; N=$2
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
cp -r /tmp/autre /tmp/mutx
for q in $3; do node /tmp/autre/tools/sondes/mutations-${q%%:*}.mjs /tmp/mutx --json --seules=${q#*:} | sed "s/^{/{\"table\":\"${q%%:*}\",/"; done > out/c-mut-$N.jsonl; wc -l out/c-*.jsonl

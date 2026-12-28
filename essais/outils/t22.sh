# t22.sh NOM LIEU HATE PLANS A B N [témoin : la branche dont l'arbre joue]
D=$PWD; mkdir -p out
if [ -n "$8" ]; then git fetch -q --depth 1 origin "$8" && git worktree add -q -f /tmp/temoin FETCH_HEAD && cd /tmp/temoin && git log --oneline -1 > $D/out/temoin.txt; fi
cp $D/essais/outils/sondes/*.mjs tools/sondes/
for k in 0 1 2 3; do node $D/essais/outils/t22.mjs "$1" "$2" "$3" "$4" $5 $6 $k > "$D/out/c-$1-$7-$k.jsonl" & done; wait
grep -h '^@echec' $D/out/c-*.jsonl; wc -l $D/out/c-*.jsonl

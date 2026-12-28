mkdir -p out
for k in 0 1 2 3; do node essais/outils/t22.mjs "$1" "$2" "$3" "$4" $5 $6 $k > "out/c-$1-$7-$k.jsonl" & done; wait
grep -h '^@echec' out/c-*.jsonl; wc -l out/c-*.jsonl

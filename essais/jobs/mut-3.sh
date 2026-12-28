mkdir -p out; L=( H4 H10 H16 L2 P2 P8 O1 O7 B3 B9 B15 G3)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/m-3-$q.jsonl 2>&1 & done; wait
cat out/m-*.jsonl | grep -v '"prise":true' | cut -c1-300

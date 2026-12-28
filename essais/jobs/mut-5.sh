mkdir -p out; L=( H6 H12 H18 L4 P4 P10 O3 O9 B5 B11 B17)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/m-5-$q.jsonl 2>&1 & done; wait
cat out/m-*.jsonl | grep -v '"prise":true' | cut -c1-300

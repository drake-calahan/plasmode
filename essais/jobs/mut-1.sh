mkdir -p out; L=(H2 H7 H12 H17 L3 P5 P10 C2 C5 C10 O5 O10 B5 B10 B15 D1 D6 D11 D16 G2 F4 F8)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/c-m1-$q.jsonl 2>&1 & done; wait

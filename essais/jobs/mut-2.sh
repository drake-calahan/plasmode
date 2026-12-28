mkdir -p out; L=(H3 H8 H13 H18 P1 P6 P11 C3 C6 O1 O6 B1 B6 B11 B16 D2 D7 D12 D17 G3 F5 F9)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/c-m2-$q.jsonl 2>&1 & done; wait

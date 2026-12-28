mkdir -p out; L=(H1 H6 H11 H16 L1 P4 P9 C1 C12 C9 O4 O9 B4 B9 B14 B19 D5 D10 D15 G1 F3 F7 F12)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/c-m0-$q.jsonl 2>&1 & done; wait

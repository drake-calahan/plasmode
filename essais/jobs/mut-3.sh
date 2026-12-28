mkdir -p out; L=(H4 H9 H14 H19 P2 P7 P12 C4 C7 O2 O7 B2 B7 B12 B17 D3 D8 D13 D18 F1 F6 F10)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/c-m3-$q.jsonl 2>&1 & done; wait

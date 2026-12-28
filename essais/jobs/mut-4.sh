mkdir -p out; L=(H5 H10 H15 H20 P3 P8 P13 C11 C8 O3 O8 B3 B8 B13 B18 D4 D9 D14 D19 F2 F13 F11)
for q in 0 1 2; do mkdir /tmp/c$q; git ls-files | tar -c -T - | tar -x -C /tmp/c$q; s=""; for ((i=q;i<${#L[@]};i+=3)); do s="$s,${L[$i]}"; done
node tools/sondes/mutations-t2b22.mjs /tmp/c$q --json --seules=${s#,} > out/c-m4-$q.jsonl 2>&1 & done; wait

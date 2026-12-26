git worktree add -q --detach /tmp/copie HEAD && mkdir -p out && node tools/sondes/mutations-t2b5.mjs /tmp/copie --json > out/c-mutations.jsonl
for x in 163b:H4,H7 e1:Q1,Q3 s2e:R1,R4,R7 t2b3b:I1,I3; do node tools/sondes/mutations-${x%%:*}.mjs /tmp/copie --json --seules=${x##*:} >> out/c-mutations.jsonl; done; true

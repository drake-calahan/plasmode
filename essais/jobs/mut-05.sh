mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A5,A19,B13,C10 > out/c-mut.jsonl || true

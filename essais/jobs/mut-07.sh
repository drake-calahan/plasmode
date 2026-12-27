mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A7,A21,B15,C12 > out/c-mut.jsonl || true

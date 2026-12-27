mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A10,B4,C1,D2 > out/c-mut.jsonl || true

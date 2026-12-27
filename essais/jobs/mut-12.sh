mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A12,B6,C3,D4 > out/c-mut.jsonl || true

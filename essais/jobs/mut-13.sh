mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A13,B7,C4,D5 > out/c-mut.jsonl || true

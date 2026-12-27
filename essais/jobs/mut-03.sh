mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A3,A17,B11,C8 > out/c-mut.jsonl || true

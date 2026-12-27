mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A2,A16,B10,C7 > out/c-mut.jsonl || true

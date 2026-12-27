mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A1,A15,B9,C6 > out/c-mut.jsonl || true

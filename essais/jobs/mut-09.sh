mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A9,B3,B17,D1 > out/c-mut.jsonl || true

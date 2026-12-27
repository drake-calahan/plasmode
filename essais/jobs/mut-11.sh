mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A11,B5,C2,D3 > out/c-mut.jsonl || true

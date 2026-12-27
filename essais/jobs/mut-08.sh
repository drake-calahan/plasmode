mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A8,B2,B16,C13 > out/c-mut.jsonl || true

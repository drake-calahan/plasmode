mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A4,A18,B12,C9 > out/c-mut.jsonl || true

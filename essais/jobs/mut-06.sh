mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A6,A20,B14,C11 > out/c-mut.jsonl || true

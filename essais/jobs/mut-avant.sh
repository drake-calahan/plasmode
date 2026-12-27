mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b3b.mjs ../w --json --seules=I2,I4 > out/c-mut.jsonl || true
node tools/sondes/mutations-164.mjs ../w --json --seules=C5,D1,F1 >> out/c-mut.jsonl || true
node tools/sondes/mutations-r3.mjs ../w --json --seules=L20 >> out/c-mut.jsonl || true

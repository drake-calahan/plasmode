git worktree add --detach ../copie HEAD > /dev/null 2>&1; node tools/sondes/mutations-s2a2.mjs ../copie --json --seules=S7,S8,S9,S10,S11 > out/c-mut-7.jsonl

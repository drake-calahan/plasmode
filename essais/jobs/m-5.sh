git worktree add --detach ../copie HEAD > /dev/null 2>&1; node tools/sondes/mutations-s2a2.mjs ../copie --json --seules=S1,S2,S3,S4,S5,S6 > out/c-mut-5.jsonl

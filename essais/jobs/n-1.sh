git worktree add --detach ../copie HEAD > /dev/null 2>&1
node tools/sondes/mutations-i3.mjs ../copie --json --seules=C4 > out/c-autres-i3.jsonl
node tools/sondes/mutations-i3b.mjs ../copie --json --seules=T1,T2 > out/c-autres-i3b.jsonl
node tools/sondes/mutations-i4.mjs ../copie --json --seules=R3 > out/c-autres-i4.jsonl
node tools/sondes/mutations-s1a.mjs ../copie --json --seules=U4 > out/c-autres-s1a.jsonl
node tools/sondes/mutations-s1b.mjs ../copie --json --seules=O1 > out/c-autres-s1b.jsonl
node tools/sondes/mutations-s1c.mjs ../copie --json --seules=P5 > out/c-autres-s1c.jsonl
node tools/sondes/mutations-s1f.mjs ../copie --json --seules=G1 > out/c-autres-s1f.jsonl
node tools/sondes/mutations-s2a1.mjs ../copie --json --seules=P9,O5,T3 > out/c-autres-s2a1.jsonl

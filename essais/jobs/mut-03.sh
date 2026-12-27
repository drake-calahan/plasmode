mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A3,A22,B19,D5,V6 | sed 's/^{/{"sonde":"mutations-t2b9",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b4.mjs ../w --json --seules=E1,E20,E39,F5,F27,C11,B17,K9,A12,D8,M6,G12,R14,W7,W26,W49,F55,A13,S11,O2,Q6 | sed 's/^{/{"sonde":"mutations-t2b4",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b11.mjs ../w --json --seules=A14,R6,D13 | sed 's/^{/{"sonde":"mutations-t2b11",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b1d.mjs ../w --json --seules=S13,M3,T16,R9,B2,B21,K9 | sed 's/^{/{"sonde":"mutations-t2b1d",/' >> out/c-mut.jsonl || true

mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A14,B11,C11,U11,W4 | sed 's/^{/{"sonde":"mutations-t2b9",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b4.mjs ../w --json --seules=E12,E31,E50,F39,C3,B9,K1,T1,N8,L10,G4,R6,V4,W18,W41,W60,F66,S2,S22,O13 | sed 's/^{/{"sonde":"mutations-t2b4",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b11.mjs ../w --json --seules=A6,L3,D5 | sed 's/^{/{"sonde":"mutations-t2b11",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b1d.mjs ../w --json --seules=S5,C1,T8,R1,R20,B13,K1,K20 | sed 's/^{/{"sonde":"mutations-t2b1d",/' >> out/c-mut.jsonl || true

mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A5,B2,C2,U2,V8 | sed 's/^{/{"sonde":"mutations-t2b9",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b4.mjs ../w --json --seules=E3,E22,E41,F8,F18,C13,X1,K11,A10,L1,M8,G14,R16,W9,W28,W51,F57,A15,S13,O4,W33 | sed 's/^{/{"sonde":"mutations-t2b4",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b11.mjs ../w --json --seules=A16,R8,D15 | sed 's/^{/{"sonde":"mutations-t2b11",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b1d.mjs ../w --json --seules=S15,M5,T18,R11,B4,B23,K11 | sed 's/^{/{"sonde":"mutations-t2b1d",/' >> out/c-mut.jsonl || true

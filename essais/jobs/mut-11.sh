mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A11,B8,C8,U8,W1 | sed 's/^{/{"sonde":"mutations-t2b9",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b4.mjs ../w --json --seules=E9,E28,E47,F25,F14,B5,X7,P3,N5,L7,G1,R3,V1,W15,W38,W57,F63,A21,S19,O10 | sed 's/^{/{"sonde":"mutations-t2b4",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b11.mjs ../w --json --seules=A3,E4,D2 | sed 's/^{/{"sonde":"mutations-t2b11",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b1d.mjs ../w --json --seules=S2,S21,T5,T24,R17,B10,D6,K17 | sed 's/^{/{"sonde":"mutations-t2b1d",/' >> out/c-mut.jsonl || true

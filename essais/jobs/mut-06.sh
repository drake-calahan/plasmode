mkdir -p out; git worktree add -q --detach ../w HEAD
node tools/sondes/mutations-t2b9.mjs ../w --json --seules=A6,B3,C3,U3,V9 | sed 's/^{/{"sonde":"mutations-t2b9",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b4.mjs ../w --json --seules=E4,E23,E42,F16,F20,C14,X2,K12,A11,L2,M9,G15,R17,W10,W29,W52,F58,A16,S14,O5,W34 | sed 's/^{/{"sonde":"mutations-t2b4",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b11.mjs ../w --json --seules=A17,R9,D16 | sed 's/^{/{"sonde":"mutations-t2b11",/' >> out/c-mut.jsonl || true
node tools/sondes/mutations-t2b1d.mjs ../w --json --seules=S16,M6,T19,R12,B5,D1,K12 | sed 's/^{/{"sonde":"mutations-t2b1d",/' >> out/c-mut.jsonl || true

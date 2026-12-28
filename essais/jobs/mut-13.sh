mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=S9,S10,S11,S12,S13,S14,S15,S16,S17,S18,S19,S20,S21,S22,S23,C1,C2,C3,C4,C5,C6,M5,M6,T1,T2,T3,T4 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b2.mjs ../copie --json --seules=P1,P2,P3 2>&1 | sed 's/^{/{"sonde":"t2b2",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

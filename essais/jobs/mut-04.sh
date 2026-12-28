mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-i2.mjs ../copie --json --seules=L1 2>&1 | sed 's/^{/{"sonde":"i2",/' >> out/c-mut-04.jsonl
node tools/sondes/mutations-i2b.mjs ../copie --json --seules=C1,C2,C3,H3 2>&1 | sed 's/^{/{"sonde":"i2b",/' >> out/c-mut-04.jsonl
node tools/sondes/mutations-i3.mjs ../copie --json --seules=S1,S2,S3,S4,P1,P2,P3,P4,P5,R1,C4,C5,C6,C9,C10 2>&1 | sed 's/^{/{"sonde":"i3",/' >> out/c-mut-04.jsonl
node tools/sondes/mutations-i3b.mjs ../copie --json --seules=X1,A1,A2,T2 2>&1 | sed 's/^{/{"sonde":"i3b",/' >> out/c-mut-04.jsonl
node tools/sondes/mutations-i4.mjs ../copie --json --seules=N1,C1,C2,C3,R1,R3,M1,X4,X10,S2 2>&1 | sed 's/^{/{"sonde":"i4",/' >> out/c-mut-04.jsonl
grep -c '"prise":true' out/c-mut-04.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-04.jsonl | cut -c1-300 >> out/resume.txt
true

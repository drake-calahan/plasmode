mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-260.mjs ../copie --json --seules=L6,L7,L8,L9,L10,L11,L12,L13,L14 2>&1 | sed 's/^{/{"sonde":"260",/' >> out/c-mut.jsonl
node tools/sondes/mutations-i1.mjs ../copie --json --seules=K3,K6 2>&1 | sed 's/^{/{"sonde":"i1",/' >> out/c-mut.jsonl
node tools/sondes/mutations-i5d.mjs ../copie --json --seules=M3,M4,M5 2>&1 | sed 's/^{/{"sonde":"i5d",/' >> out/c-mut.jsonl
node tools/sondes/mutations-l25.mjs ../copie --json --seules=N11 2>&1 | sed 's/^{/{"sonde":"l25",/' >> out/c-mut.jsonl
node tools/sondes/mutations-s1d.mjs ../copie --json --seules=C21 2>&1 | sed 's/^{/{"sonde":"s1d",/' >> out/c-mut.jsonl
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=O1,O2,O3,O4,O5,O6,O7,O8,O9,R4,R5,R6,R7,R8 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

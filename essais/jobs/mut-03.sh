mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-260.mjs ../copie --json --seules=A1,A4,A5,A6,A7,A8,A9,A10,A11,R1,R4,R5,R6,M1,M2 2>&1 | sed 's/^{/{"sonde":"260",/' >> out/c-mut-03.jsonl
node tools/sondes/mutations-260.mjs ../copie --json --seules=M3,M4,M5,M6,M7,H11 2>&1 | sed 's/^{/{"sonde":"260",/' >> out/c-mut-03.jsonl
node tools/sondes/mutations-i1.mjs ../copie --json --seules=M3,M5,M6,M7,M9,M10,M11,C5,D1,B82f,B82h,K3,K7 2>&1 | sed 's/^{/{"sonde":"i1",/' >> out/c-mut-03.jsonl
grep -c '"prise":true' out/c-mut-03.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-03.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-163a.mjs ../copie --json --seules=A7,A8,A12,B1,B3,B4 2>&1 | sed 's/^{/{"sonde":"163a",/' >> out/c-mut.jsonl
node tools/sondes/mutations-164.mjs ../copie --json --seules=B4,B5,B6 2>&1 | sed 's/^{/{"sonde":"164",/' >> out/c-mut.jsonl
node tools/sondes/mutations-260.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,R1,R2,R3,R4,R5,R6,R7,M1,M2,M3 2>&1 | sed 's/^{/{"sonde":"260",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

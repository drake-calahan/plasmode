mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=M2,M3,M4,M5,M6,M7,M8,M12,U4 2>&1 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b6.mjs ../copie --json --seules=T1,T2,T3,T4,T5,T6,D1,D2,D3,C1,C2,C3,C4,R1,R2,R3,R4,R5,R6,R7,R8 2>&1 | sed 's/^{/{"sonde":"t2b6",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

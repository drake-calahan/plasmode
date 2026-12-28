mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=S16,S17,S18,S19,S20,S21,S22,S23,C1,C2,C3,C4,C5,C6,M1 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut-18.jsonl
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=M2,M5,M6,T1,T2,T3,T4,T17,T23,T24,T25,T26,R1,R2,R3 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut-18.jsonl
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=R4,R5,R6,R7,R8,R9,R10,R11,R12,R13,R14,R15,R16,R17,R18 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut-18.jsonl
grep -c '"prise":true' out/c-mut-18.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-18.jsonl | cut -c1-300 >> out/resume.txt
true

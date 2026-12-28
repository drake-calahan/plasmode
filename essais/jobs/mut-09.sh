mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=E6,E7,E8,E9,E11,E12,R1,R2,R3,T3,M5,M6,M7,M10,M12 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut-09.jsonl
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=M13,V2,V5,V7,V8,V9,V10,V12,V13,V14,V15,V16,V17,V18,V20 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut-09.jsonl
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=V23,V26 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut-09.jsonl
node tools/sondes/mutations-s2c3.mjs ../copie --json --seules=R4,R8,R12,R13,C4,C5,C6,G1,G5,G6,G7,G8,G10,G14,G15 2>&1 | sed 's/^{/{"sonde":"s2c3",/' >> out/c-mut-09.jsonl
grep -c '"prise":true' out/c-mut-09.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-09.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-160.mjs ../copie --json --seules=J5,J6,J7,J8,J9,L1,L2,L3,L4,L5,F1,P1,P2,P3,P4 2>&1 | sed 's/^{/{"sonde":"160",/' >> out/c-mut-01.jsonl
node tools/sondes/mutations-160.mjs ../copie --json --seules=G1,I1,I2,I3 2>&1 | sed 's/^{/{"sonde":"160",/' >> out/c-mut-01.jsonl
node tools/sondes/mutations-162.mjs ../copie --json --seules=E3 2>&1 | sed 's/^{/{"sonde":"162",/' >> out/c-mut-01.jsonl
node tools/sondes/mutations-163a.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,A7,A8,A9,A12,B1,B2,B3,B4,C1 2>&1 | sed 's/^{/{"sonde":"163a",/' >> out/c-mut-01.jsonl
grep -c '"prise":true' out/c-mut-01.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-01.jsonl | cut -c1-300 >> out/resume.txt
true

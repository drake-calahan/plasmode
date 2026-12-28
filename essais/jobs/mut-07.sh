mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=O1,O2,O3,O4,O5,O6,O7,O8,R4,R5,R6,R7,R8,C1,C2 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut-07.jsonl
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=C3,Q1,Q2,Q3,D1,D2,D3,D4,D5,D6,D7,W7,T1,T2,T3 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut-07.jsonl
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=E5,E6,E7,E10,F2,F3,F7,F8,F9,F10,F12,G1,G2,G3,G4 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut-07.jsonl
grep -c '"prise":true' out/c-mut-07.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-07.jsonl | cut -c1-300 >> out/resume.txt
true

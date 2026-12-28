mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b17.mjs ../copie --json --seules=B2,B3,B4,B5,B8,M1,M2,M3,M5,M6,C1,C2,C3,C4,C5 2>&1 | sed 's/^{/{"sonde":"t2b17",/' >> out/c-mut-15.jsonl
node tools/sondes/mutations-t2b17.mjs ../copie --json --seules=C6,C7,U1,U2,U5,U7 2>&1 | sed 's/^{/{"sonde":"t2b17",/' >> out/c-mut-15.jsonl
node tools/sondes/mutations-t2b19.mjs ../copie --json --seules=C4,C5,C6,C12,D1,D2,D7,E1,H7,M16,M17,M18,M19,M20,M21 2>&1 | sed 's/^{/{"sonde":"t2b19",/' >> out/c-mut-15.jsonl
grep -c '"prise":true' out/c-mut-15.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-15.jsonl | cut -c1-300 >> out/resume.txt
true

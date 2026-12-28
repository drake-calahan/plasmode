mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b12.mjs ../copie --json --seules=G1,G2,G3,G4,G5,G6,G7,G8,G9,G10,G11,A1,A2,A3,A4 2>&1 | sed 's/^{/{"sonde":"t2b12",/' >> out/c-mut-13.jsonl
node tools/sondes/mutations-t2b12.mjs ../copie --json --seules=A5,A6,A7,A8,A9,A10,V1,V2,V3,V4,V5,V6,V7,V8,V9 2>&1 | sed 's/^{/{"sonde":"t2b12",/' >> out/c-mut-13.jsonl
node tools/sondes/mutations-t2b12.mjs ../copie --json --seules=V10,V11,V12,B1,B2,B3,T1,T2,T3,U11,U12 2>&1 | sed 's/^{/{"sonde":"t2b12",/' >> out/c-mut-13.jsonl
grep -c '"prise":true' out/c-mut-13.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-13.jsonl | cut -c1-300 >> out/resume.txt
true

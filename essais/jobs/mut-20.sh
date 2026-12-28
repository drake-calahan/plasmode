mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b6.mjs ../copie --json --seules=R9,R10,R11,R12 2>&1 | sed 's/^{/{"sonde":"t2b6",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t31.mjs ../copie --json --seules=O1,O9,R17,P9,S1,S2,S3,S4,S5,S6,S7,S8,S9,A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12,A13 2>&1 | sed 's/^{/{"sonde":"t31",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

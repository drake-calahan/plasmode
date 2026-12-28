mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=B24,B25,A1,A4,A5,A6,A7,A8,A10,A11,A12,A13,D2,D3,D4 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut-20.jsonl
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=S3,S4,Z7,Z18,Z19,E1,E2,E3,E4,E5,E6 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut-20.jsonl
node tools/sondes/mutations-t2b24.mjs ../copie --json --seules=L11,L12,L14,L13,L1,L2,L3,L4,L5,L6,L7,L8,L9,L10,L15 2>&1 | sed 's/^{/{"sonde":"t2b24",/' >> out/c-mut-20.jsonl
grep -c '"prise":true' out/c-mut-20.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-20.jsonl | cut -c1-300 >> out/resume.txt
true

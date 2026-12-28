mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R2,R8,G6,G12,D5,V4,V10,L1,L7,L13,C2,C8,C14,F6,H1,H7,H13,H19,H25 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-39.jsonl
grep -c '"prise":true' out/c-mut-39.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-39.jsonl | cut -c1-300 >> out/resume.txt
true

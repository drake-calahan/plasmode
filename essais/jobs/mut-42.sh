mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R5,G3,G9,D2,V1,V7,V13,L4,L10,L16,C5,C11,F3,F9,H4,H10,H16,H22,H28 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-42.jsonl
grep -c '"prise":true' out/c-mut-42.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-42.jsonl | cut -c1-300 >> out/resume.txt
true

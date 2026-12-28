mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R1,R7,G5,G11,D4,V3,V9,V15,L6,L12,C1,C7,C13,F5,F11,H6,H12,H18,H24,H30 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-38.jsonl
grep -c '"prise":true' out/c-mut-38.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-38.jsonl | cut -c1-300 >> out/resume.txt
true

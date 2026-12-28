mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t35.mjs ../copie --json --seules=B5,B6,B7,B8,B9,B10,B11,B12,R1,R2,R3,R4,R5,N1,N2,N3,N4,N5,N6,N7,N8,N9,C1,C2,C3,C4,C5,C6,C7,C8 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

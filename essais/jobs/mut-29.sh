mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b25.mjs ../copie --json --seules=B13,B14,C1,C2,C3,C4,C5,C6,C7,C8,C9,C10,C11 2>&1 | sed 's/^{/{"sonde":"t2b25",/' >> out/c-mut-29.jsonl
grep -c '"prise":true' out/c-mut-29.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-29.jsonl | cut -c1-300 >> out/resume.txt
true

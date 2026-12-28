mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b25.mjs ../copie --json --seules=B2,B3,B4,B5,B15,B16,B6,B7,B8,B9,B10,B11,B12 2>&1 | sed 's/^{/{"sonde":"t2b25",/' >> out/c-mut-28.jsonl
grep -c '"prise":true' out/c-mut-28.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-28.jsonl | cut -c1-300 >> out/resume.txt
true

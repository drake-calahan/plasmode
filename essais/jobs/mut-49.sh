mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b29.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"t2b29",/' >> out/c-mut-49.jsonl
grep -c '"prise":true' out/c-mut-49.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-49.jsonl | cut -c1-300 >> out/resume.txt
true

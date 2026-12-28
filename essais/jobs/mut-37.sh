mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-l24.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"l24",/' >> out/c-mut-37.jsonl
node tools/sondes/mutations-l25.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"l25",/' >> out/c-mut-37.jsonl
node tools/sondes/mutations-l34.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"l34",/' >> out/c-mut-37.jsonl
node tools/sondes/mutations-i5d.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"i5d",/' >> out/c-mut-37.jsonl
grep -c '"prise":true' out/c-mut-37.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-37.jsonl | cut -c1-300 >> out/resume.txt
true

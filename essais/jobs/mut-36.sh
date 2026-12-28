mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-159.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"159",/' >> out/c-mut-36.jsonl
node tools/sondes/mutations-171.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"171",/' >> out/c-mut-36.jsonl
node tools/sondes/mutations-e1.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"e1",/' >> out/c-mut-36.jsonl
node tools/sondes/mutations-e3.mjs ../copie --json 2>&1 | sed 's/^{/{"sonde":"e3",/' >> out/c-mut-36.jsonl
grep -c '"prise":true' out/c-mut-36.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-36.jsonl | cut -c1-300 >> out/resume.txt
true

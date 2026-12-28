mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t35.mjs ../copie --json --seules=B8,B9,B10,B11,N8,N9,C6,C7,C8,F3,F4,F5,F6,F7,F12 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut-26.jsonl
node tools/sondes/mutations-t35.mjs ../copie --json --seules=F13,F14,F15,W13 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut-26.jsonl
grep -c '"prise":true' out/c-mut-26.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-26.jsonl | cut -c1-300 >> out/resume.txt
true

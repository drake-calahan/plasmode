mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t35.mjs ../copie --json --seules=W4,W5,W6,W7,W8,W9,W10,W11,W12,W13,W14 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

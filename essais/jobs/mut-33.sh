mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b27.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,A7 2>&1 | sed 's/^{/{"sonde":"t2b27",/' >> out/c-mut-33.jsonl
grep -c '"prise":true' out/c-mut-33.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-33.jsonl | cut -c1-300 >> out/resume.txt
true

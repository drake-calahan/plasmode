mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b27.mjs ../copie --json --seules=E1,E2,E3,E4,E5,E6 2>&1 | sed 's/^{/{"sonde":"t2b27",/' >> out/c-mut-35.jsonl
grep -c '"prise":true' out/c-mut-35.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-35.jsonl | cut -c1-300 >> out/resume.txt
true

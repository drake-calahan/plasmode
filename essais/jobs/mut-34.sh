mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b27.mjs ../copie --json --seules=C1,C2,C3,C4,C5,C6,T1 2>&1 | sed 's/^{/{"sonde":"t2b27",/' >> out/c-mut-34.jsonl
grep -c '"prise":true' out/c-mut-34.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-34.jsonl | cut -c1-300 >> out/resume.txt
true

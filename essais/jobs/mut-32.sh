mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b26.mjs ../copie --json --seules=E5,E6,E7,E8,L1,L2,L3,D1,D2,D3,M1,M2 2>&1 | sed 's/^{/{"sonde":"t2b26",/' >> out/c-mut-32.jsonl
grep -c '"prise":true' out/c-mut-32.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-32.jsonl | cut -c1-300 >> out/resume.txt
true

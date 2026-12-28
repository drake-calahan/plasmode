mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b26.mjs ../copie --json --seules=P1,P2,P3,P4,P5,P6,P7,P8,P9,E1,E2,E3,E4 2>&1 | sed 's/^{/{"sonde":"t2b26",/' >> out/c-mut-31.jsonl
grep -c '"prise":true' out/c-mut-31.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-31.jsonl | cut -c1-300 >> out/resume.txt
true

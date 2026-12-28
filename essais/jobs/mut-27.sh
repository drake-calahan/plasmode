mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b25.mjs ../copie --json --seules=S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S12,B1 2>&1 | sed 's/^{/{"sonde":"t2b25",/' >> out/c-mut-27.jsonl
grep -c '"prise":true' out/c-mut-27.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-27.jsonl | cut -c1-300 >> out/resume.txt
true

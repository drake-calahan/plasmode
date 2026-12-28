mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b18.mjs ../copie --json --seules=A4,B2,B7,C3,C8,C13,D3,D8,E3,E8,E13,E18,E23,E28,E33,E38,E43,F5,F11,F16,F21,F26,F31,F36 2>&1 | sed 's/^{/{"sonde":"t2b18",/' >> out/c-mut-47.jsonl
grep -c '"prise":true' out/c-mut-47.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-47.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b18.mjs ../copie --json --seules=A2,A7,B5,C1,C6,C11,D1,D6,E1,E6,E11,E16,E21,E26,E31,E36,E41,F3,F9,F14,F19,F24,F29,F34 2>&1 | sed 's/^{/{"sonde":"t2b18",/' >> out/c-mut-45.jsonl
grep -c '"prise":true' out/c-mut-45.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-45.jsonl | cut -c1-300 >> out/resume.txt
true

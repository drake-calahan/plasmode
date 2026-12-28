mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b18.mjs ../copie --json --seules=A5,B3,B8,C4,C9,C14,D4,D9,E4,E9,E14,E19,E24,E29,E34,E39,F1,F6,F12,F17,F22,F27,F32,F37 2>&1 | sed 's/^{/{"sonde":"t2b18",/' >> out/c-mut-48.jsonl
grep -c '"prise":true' out/c-mut-48.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-48.jsonl | cut -c1-300 >> out/resume.txt
true

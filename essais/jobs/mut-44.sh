mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b18.mjs ../copie --json --seules=A1,A6,B4,B9,C5,C10,C15,D5,D10,E5,E10,E15,E20,E25,E30,E35,E40,F2,F7,F13,F18,F23,F28,F33,F38 2>&1 | sed 's/^{/{"sonde":"t2b18",/' >> out/c-mut-44.jsonl
grep -c '"prise":true' out/c-mut-44.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-44.jsonl | cut -c1-300 >> out/resume.txt
true

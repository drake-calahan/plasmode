mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b18.mjs ../copie --json --seules=A3,B1,B6,C2,C7,C12,D2,D7,E2,E7,E12,E17,E22,E27,E32,E37,E42,F4,F10,F15,F20,F25,F30,F35 2>&1 | sed 's/^{/{"sonde":"t2b18",/' >> out/c-mut-46.jsonl
grep -c '"prise":true' out/c-mut-46.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-46.jsonl | cut -c1-300 >> out/resume.txt
true

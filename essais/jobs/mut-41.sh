mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R4,G2,G8,D1,D7,V6,V12,L3,L9,L15,C4,C10,F2,F8,H3,H9,H15,H21,H27 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-41.jsonl
grep -c '"prise":true' out/c-mut-41.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-41.jsonl | cut -c1-300 >> out/resume.txt
true

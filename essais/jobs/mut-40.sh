mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R3,G1,G7,G13,D6,V5,V11,L2,L8,L14,C3,C9,F1,F7,H2,H8,H14,H20,H26 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-40.jsonl
grep -c '"prise":true' out/c-mut-40.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-40.jsonl | cut -c1-300 >> out/resume.txt
true

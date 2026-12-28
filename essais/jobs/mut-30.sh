mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b25.mjs ../copie --json --seules=C12,C13,C14,C15,G1,G2,G3,G4,G5,G6,G7 2>&1 | sed 's/^{/{"sonde":"t2b25",/' >> out/c-mut-30.jsonl
grep -c '"prise":true' out/c-mut-30.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-30.jsonl | cut -c1-300 >> out/resume.txt
true

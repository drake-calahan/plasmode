mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=T9,T10,T11,Z1,Z2,Z3,Z4,Z5,Z6,Z7,Z8,Z17,Z18,Z19,E1,E2,E3,E4,E5,E6,Z9,Z10,Z11,Z12,Z13,Z14,Z15,Z16 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b3a.mjs ../copie --json --seules=I14 2>&1 | sed 's/^{/{"sonde":"t2b3a",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=M1 2>&1 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

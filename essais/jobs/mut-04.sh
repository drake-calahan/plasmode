mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=C1,C2,C3,Q1,Q2,Q3,V1,V6,V7,V8,V11,V12,V13,V14,V15 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut.jsonl
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=V2,V5,V7,V8,V9,V10,V11,V12,V13,V14,V15,V16,V17,V18,V20 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

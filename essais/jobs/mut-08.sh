mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=G5,G6,G7,G8,G9,G10,H1,H2,X2,X7,X9,X11,X12,X13,V1 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut-08.jsonl
node tools/sondes/mutations-s2c1.mjs ../copie --json --seules=V6,V7,V8,V11,V12,V13,V14,V15 2>&1 | sed 's/^{/{"sonde":"s2c1",/' >> out/c-mut-08.jsonl
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=A4,A6,A8,A9,H1,H2,H3,H4,H5,Y1,Y9,Y16,Y20,Y21,Y24 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut-08.jsonl
grep -c '"prise":true' out/c-mut-08.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-08.jsonl | cut -c1-300 >> out/resume.txt
true

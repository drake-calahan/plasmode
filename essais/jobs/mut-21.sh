mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b24.mjs ../copie --json --seules=L16,H1,H2,H3,H4 2>&1 | sed 's/^{/{"sonde":"t2b24",/' >> out/c-mut-21.jsonl
node tools/sondes/mutations-t2b3a.mjs ../copie --json --seules=C8,H11,H12,H13,R11,T25,I1,I2,I3,I4,I5,I6,I7,I8,I9 2>&1 | sed 's/^{/{"sonde":"t2b3a",/' >> out/c-mut-21.jsonl
node tools/sondes/mutations-t2b3a.mjs ../copie --json --seules=I10,I11,I12,I13,I14,I15,I16,I17 2>&1 | sed 's/^{/{"sonde":"t2b3a",/' >> out/c-mut-21.jsonl
node tools/sondes/mutations-t2b3b.mjs ../copie --json --seules=G1,H1,H2,H3,H4,J4,J5,K7,K8 2>&1 | sed 's/^{/{"sonde":"t2b3b",/' >> out/c-mut-21.jsonl
grep -c '"prise":true' out/c-mut-21.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-21.jsonl | cut -c1-300 >> out/resume.txt
true

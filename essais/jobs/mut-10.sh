mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c3.mjs ../copie --json --seules=G16,A1,A3,P11,P18,P21,B1 2>&1 | sed 's/^{/{"sonde":"s2c3",/' >> out/c-mut-10.jsonl
node tools/sondes/mutations-s2e.mjs ../copie --json --seules=L12,L16,G10,G11,R6,V4,E5,E13,E21,F22 2>&1 | sed 's/^{/{"sonde":"s2e",/' >> out/c-mut-10.jsonl
node tools/sondes/mutations-s2f.mjs ../copie --json --seules=A9,B9,C1,C2,C3,C4,F5,Q3,Q4,Q5,Q6,Q12 2>&1 | sed 's/^{/{"sonde":"s2f",/' >> out/c-mut-10.jsonl
node tools/sondes/mutations-s2i.mjs ../copie --json --seules=B7,C1,D4,F1,F2,F3,F4,F5,G1,G2,H1,H2,H3,H4,H5 2>&1 | sed 's/^{/{"sonde":"s2i",/' >> out/c-mut-10.jsonl
grep -c '"prise":true' out/c-mut-10.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-10.jsonl | cut -c1-300 >> out/resume.txt
true

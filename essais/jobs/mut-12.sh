mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b10.mjs ../copie --json --seules=D15,D16 2>&1 | sed 's/^{/{"sonde":"t2b10",/' >> out/c-mut-12.jsonl
node tools/sondes/mutations-t2b11.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12,A13,A15,A18 2>&1 | sed 's/^{/{"sonde":"t2b11",/' >> out/c-mut-12.jsonl
node tools/sondes/mutations-t2b11.mjs ../copie --json --seules=L1,L2,L3,L4,L5,R10 2>&1 | sed 's/^{/{"sonde":"t2b11",/' >> out/c-mut-12.jsonl
node tools/sondes/mutations-t2b12.mjs ../copie --json --seules=W11,W12,H1,H2,H3,H4,H5,H6,H8,H9,H10,H11,H12,H13,H14 2>&1 | sed 's/^{/{"sonde":"t2b12",/' >> out/c-mut-12.jsonl
grep -c '"prise":true' out/c-mut-12.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-12.jsonl | cut -c1-300 >> out/resume.txt
true

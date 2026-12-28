mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b2.mjs ../copie --json --seules=L1,L2,L3 2>&1 | sed 's/^{/{"sonde":"t2b2",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=H1,H2,H3,H4,H5,H6,H7,H8,H9,H10,H11,H12,H13,H14,H15,H16,H17,H18,H19,H20,H21,H22,H23,H24,H25,F1,F2 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

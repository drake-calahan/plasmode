mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2i.mjs ../copie --json --seules=F5,G1,G2,G5,H1,H2,H3,H4,H5,H7,H8,H10,H11,I7 2>&1 | sed 's/^{/{"sonde":"s2i",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b10.mjs ../copie --json --seules=F6,P2,P3,P4,P5,P6,P7,P8,P9,P10,P11,P12,P13,P14,P15,P16 2>&1 | sed 's/^{/{"sonde":"t2b10",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

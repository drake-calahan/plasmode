mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t32.mjs ../copie --json --seules=H3,H4,H5,H6,H7,H8 2>&1 | sed 's/^{/{"sonde":"t32",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t33.mjs ../copie --json --seules=S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,C1,C2,C3,C4,C5,C6,C7,C8,C9,C10,C11,C12,C13 2>&1 | sed 's/^{/{"sonde":"t33",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

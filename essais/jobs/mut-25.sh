mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t31.mjs ../copie --json --seules=T7,T8,T9 2>&1 | sed 's/^{/{"sonde":"t31",/' >> out/c-mut-25.jsonl
node tools/sondes/mutations-t32.mjs ../copie --json --seules=E5,E6,E7,E8,H1,H2,H3,H4,H5,H7,H8 2>&1 | sed 's/^{/{"sonde":"t32",/' >> out/c-mut-25.jsonl
node tools/sondes/mutations-t33.mjs ../copie --json --seules=S9,S10,G1,G2,G3,E12,E13,V15,V16,V17,V18,V19,V20,V21,V22 2>&1 | sed 's/^{/{"sonde":"t33",/' >> out/c-mut-25.jsonl
node tools/sondes/mutations-t33.mjs ../copie --json --seules=K12,K13,K14,K15 2>&1 | sed 's/^{/{"sonde":"t33",/' >> out/c-mut-25.jsonl
node tools/sondes/mutations-t35.mjs ../copie --json --seules=T16,P8,P9,P10,P11,P12,P13,P14,B1,B2,B3,B4,B5,B6,B7 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut-25.jsonl
grep -c '"prise":true' out/c-mut-25.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-25.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s2c2.mjs ../copie --json --seules=V23,V26 2>&1 | sed 's/^{/{"sonde":"s2c2",/' >> out/c-mut.jsonl
node tools/sondes/mutations-s2c3.mjs ../copie --json --seules=G14,G15,G16,P1,P2,P3,P4,P5,P6,P7,P8,P9,P10,P11,P12,P13,P14,P15,P18,P20,P21 2>&1 | sed 's/^{/{"sonde":"s2c3",/' >> out/c-mut.jsonl
node tools/sondes/mutations-s2i.mjs ../copie --json --seules=B7,C1,D4,F1,F2,F3,F4 2>&1 | sed 's/^{/{"sonde":"s2i",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t35.mjs ../copie --json --seules=T7,T8,T9,T10,T11,T12,T13,T14,T15,T16,T17,T18,P1,P2,P3,P4,P5,P6,P7,P8,P9,P10,P11,P12,P13,P14,B1,B2,B3,B4 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

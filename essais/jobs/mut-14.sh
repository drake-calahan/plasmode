mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b2.mjs ../copie --json --seules=P4,P5,P6,P7,P8,P9,S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S12,S13,B1,B2,J1,J2,J3,J4,J5,J6,J7,J8,J9 2>&1 | sed 's/^{/{"sonde":"t2b2",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

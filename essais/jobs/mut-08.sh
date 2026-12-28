mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b17.mjs ../copie --json --seules=D4,D5,D6,D7,D8,D9,D10,D11,D12,F1,F2,V1,V2,V3,V4,V5,V6,V7,P1,P2,P3,R1,R2,A1,A2,A3,A4,A5,A6,B1 2>&1 | sed 's/^{/{"sonde":"t2b17",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

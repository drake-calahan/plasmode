mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b13.mjs ../copie --json --seules=P4,P8,N1 2>&1 | sed 's/^{/{"sonde":"t2b13",/' >> out/c-mut-14.jsonl
node tools/sondes/mutations-t2b14.mjs ../copie --json --seules=P4,P5,P6 2>&1 | sed 's/^{/{"sonde":"t2b14",/' >> out/c-mut-14.jsonl
node tools/sondes/mutations-t2b15.mjs ../copie --json --seules=C23,T8,T9,D11,D12,D13,D14,D15,D18 2>&1 | sed 's/^{/{"sonde":"t2b15",/' >> out/c-mut-14.jsonl
node tools/sondes/mutations-t2b16.mjs ../copie --json --seules=L9,L18,L19,L20 2>&1 | sed 's/^{/{"sonde":"t2b16",/' >> out/c-mut-14.jsonl
node tools/sondes/mutations-t2b17.mjs ../copie --json --seules=D12,F1,F2,V1,V2,V3,V5,V6,V7,P3,R1,R2,A3,A4,B1 2>&1 | sed 's/^{/{"sonde":"t2b17",/' >> out/c-mut-14.jsonl
grep -c '"prise":true' out/c-mut-14.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-14.jsonl | cut -c1-300 >> out/resume.txt
true

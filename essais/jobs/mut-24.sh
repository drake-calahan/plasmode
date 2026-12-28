mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b9.mjs ../copie --json --seules=B8,B9,B10,B11,B12,B13,B14,B15,B16,U10,U11,U13,E1,E2,E3 2>&1 | sed 's/^{/{"sonde":"t2b9",/' >> out/c-mut-24.jsonl
node tools/sondes/mutations-t2b9.mjs ../copie --json --seules=E4 2>&1 | sed 's/^{/{"sonde":"t2b9",/' >> out/c-mut-24.jsonl
node tools/sondes/mutations-t31.mjs ../copie --json --seules=E17,E18,D14,D6,D7,D11,D12,R17,L5,L6,P1,P2,P3,P4,P5 2>&1 | sed 's/^{/{"sonde":"t31",/' >> out/c-mut-24.jsonl
node tools/sondes/mutations-t31.mjs ../copie --json --seules=P6,P7,P8,P10,P11,K10,K11,K12,A1,A2,A18,A20,A24,T2,T3 2>&1 | sed 's/^{/{"sonde":"t31",/' >> out/c-mut-24.jsonl
grep -c '"prise":true' out/c-mut-24.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-24.jsonl | cut -c1-300 >> out/resume.txt
true

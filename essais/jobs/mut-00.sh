mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-155.mjs ../copie --json --seules=D1a,D1b,D1c,D1d,D3a,D3c,D3d,D6b,D7a,D7b,D7c,D9a,D9b 2>&1 | sed 's/^{/{"sonde":"155",/' >> out/c-mut-00.jsonl
node tools/sondes/mutations-157.mjs ../copie --json --seules=V4,T1,T2,T3,T4,T5,R1,R2,R3,R4,H1,H2,H3,H4,H5 2>&1 | sed 's/^{/{"sonde":"157",/' >> out/c-mut-00.jsonl
node tools/sondes/mutations-157.mjs ../copie --json --seules=H6,H7,H8,H9,H10,B1,B3,B4,K3,N3,S8,S9 2>&1 | sed 's/^{/{"sonde":"157",/' >> out/c-mut-00.jsonl
grep -c '"prise":true' out/c-mut-00.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-00.jsonl | cut -c1-300 >> out/resume.txt
true

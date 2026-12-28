mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-s1d.mjs ../copie --json --seules=C21,C22,C23,C24,C25,C26 2>&1 | sed 's/^{/{"sonde":"s1d",/' >> out/c-mut-06.jsonl
node tools/sondes/mutations-s1e.mjs ../copie --json --seules=O2a,O2b,N1,N5,Z15,T1,T2,T3,T5,T6,L6,L9,L15,X2,X2s 2>&1 | sed 's/^{/{"sonde":"s1e",/' >> out/c-mut-06.jsonl
node tools/sondes/mutations-s1e.mjs ../copie --json --seules=X2r,M3 2>&1 | sed 's/^{/{"sonde":"s1e",/' >> out/c-mut-06.jsonl
node tools/sondes/mutations-s1f.mjs ../copie --json --seules=B1,B4,B5,C1,C2,C3,C4,C5,C8,F4,F5,F6,Z1,Z12 2>&1 | sed 's/^{/{"sonde":"s1f",/' >> out/c-mut-06.jsonl
grep -c '"prise":true' out/c-mut-06.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-06.jsonl | cut -c1-300 >> out/resume.txt
true

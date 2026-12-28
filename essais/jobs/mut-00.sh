mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-155.mjs ../copie --json --seules=D1a,D1b,D1c,D1d 2>&1 | sed 's/^{/{"sonde":"155",/' >> out/c-mut.jsonl
node tools/sondes/mutations-157.mjs ../copie --json --seules=T4,T5,R2,R3,R4,H1,H2,H3,H4,H5,H6,H7,H8,H9,H10 2>&1 | sed 's/^{/{"sonde":"157",/' >> out/c-mut.jsonl
node tools/sondes/mutations-160.mjs ../copie --json --seules=J5,J6,J7,J8,J9,L1,L2,L3,L4,L5,F1 2>&1 | sed 's/^{/{"sonde":"160",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

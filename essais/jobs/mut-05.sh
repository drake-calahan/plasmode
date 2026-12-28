mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-i4c.mjs ../copie --json --seules=U1,U3,U4,E4 2>&1 | sed 's/^{/{"sonde":"i4c",/' >> out/c-mut-05.jsonl
node tools/sondes/mutations-p1.mjs ../copie --json --seules=M10 2>&1 | sed 's/^{/{"sonde":"p1",/' >> out/c-mut-05.jsonl
node tools/sondes/mutations-s1b.mjs ../copie --json --seules=E1,M2,M3 2>&1 | sed 's/^{/{"sonde":"s1b",/' >> out/c-mut-05.jsonl
node tools/sondes/mutations-s1d.mjs ../copie --json --seules=B1,G2,G3,G4,G5,G6,G7,G8,G9,G10,G12,G13,M1,M2,P1 2>&1 | sed 's/^{/{"sonde":"s1d",/' >> out/c-mut-05.jsonl
node tools/sondes/mutations-s1d.mjs ../copie --json --seules=P2,P3,E2,E3,E5,E7,E10,E11,C4,C5,C11,C13,C16,C18,C19 2>&1 | sed 's/^{/{"sonde":"s1d",/' >> out/c-mut-05.jsonl
grep -c '"prise":true' out/c-mut-05.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-05.jsonl | cut -c1-300 >> out/resume.txt
true

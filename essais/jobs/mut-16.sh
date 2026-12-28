mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b19.mjs ../copie --json --seules=M22,M25,M26 2>&1 | sed 's/^{/{"sonde":"t2b19",/' >> out/c-mut-16.jsonl
node tools/sondes/mutations-t2b1a.mjs ../copie --json --seules=E5,E6,E7,E8,E15,E16,C9,F1,F2,F3,F4,F5 2>&1 | sed 's/^{/{"sonde":"t2b1a",/' >> out/c-mut-16.jsonl
node tools/sondes/mutations-t2b1b.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,A7,A8,A9,A10,A11,A12,A13,A14,A15 2>&1 | sed 's/^{/{"sonde":"t2b1b",/' >> out/c-mut-16.jsonl
node tools/sondes/mutations-t2b1b.mjs ../copie --json --seules=H1,H2,C1,C2,C3,C4,C5,C6,C7,C8,C9,C10,C11,F5,G1 2>&1 | sed 's/^{/{"sonde":"t2b1b",/' >> out/c-mut-16.jsonl
grep -c '"prise":true' out/c-mut-16.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-16.jsonl | cut -c1-300 >> out/resume.txt
true

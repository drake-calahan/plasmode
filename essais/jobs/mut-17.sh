mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b1b.mjs ../copie --json --seules=G2,G3,G4,G5,G6,G7,G8,G9,G10,G12,G13 2>&1 | sed 's/^{/{"sonde":"t2b1b",/' >> out/c-mut-17.jsonl
node tools/sondes/mutations-t2b1c.mjs ../copie --json --seules=A17,A18,A19,A20,A21,A24,A25,A26,A27,A29,A30,A33,A41,A42,A43 2>&1 | sed 's/^{/{"sonde":"t2b1c",/' >> out/c-mut-17.jsonl
node tools/sondes/mutations-t2b1c.mjs ../copie --json --seules=A44 2>&1 | sed 's/^{/{"sonde":"t2b1c",/' >> out/c-mut-17.jsonl
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=S1,S2,S3,S4,S5,S6,S7,S8,S9,S10,S11,S12,S13,S14,S15 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut-17.jsonl
grep -c '"prise":true' out/c-mut-17.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-17.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t31.mjs ../copie --json --seules=A14,A15,A16,A17,A18,A19,A20,A21,A22,A23,A24,H6,T2 2>&1 | sed 's/^{/{"sonde":"t31",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t32.mjs ../copie --json --seules=P7,F1,F2,F3,F4,F5,F6,E1,E2,E3,E4,E5,E6,E7,E8,H1,H2 2>&1 | sed 's/^{/{"sonde":"t32",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

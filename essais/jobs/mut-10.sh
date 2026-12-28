mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b19.mjs ../copie --json --seules=C6,C7,C10,C12,D1,D2,D7,E1,E2,H7,K1,K2,K3,M16,M17,M18,M19,M20,M21,M22,M25,M26 2>&1 | sed 's/^{/{"sonde":"t2b19",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b1a.mjs ../copie --json --seules=C10,C11,C12,F1,F2,F3,F4,F5 2>&1 | sed 's/^{/{"sonde":"t2b1a",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t33.mjs ../copie --json --seules=C14,C15,C16,C17,C18,C19,C20,C21,C22,C23,C24,L1,L2,L3,L4,L5,L6,L7,L8,L9,G1,G2,G3,V24 2>&1 | sed 's/^{/{"sonde":"t33",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t35.mjs ../copie --json --seules=T1,T2,T3,T4,T5,T6 2>&1 | sed 's/^{/{"sonde":"t35",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

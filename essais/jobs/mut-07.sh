mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b10.mjs ../copie --json --seules=P17,P18,G4,G5,G6,G7,G8,G9,G10,G12,G13,G14,G15,G16,G17,G18,G20,G27,G29 2>&1 | sed 's/^{/{"sonde":"t2b10",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b12.mjs ../copie --json --seules=H14,T1,T2,T3,U11,U12 2>&1 | sed 's/^{/{"sonde":"t2b12",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b16.mjs ../copie --json --seules=L18,L19 2>&1 | sed 's/^{/{"sonde":"t2b16",/' >> out/c-mut.jsonl
node tools/sondes/mutations-t2b17.mjs ../copie --json --seules=D1,D2,D3 2>&1 | sed 's/^{/{"sonde":"t2b17",/' >> out/c-mut.jsonl
grep -c '"prise":true' out/c-mut.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut.jsonl | cut -c1-300 >> out/resume.txt
true

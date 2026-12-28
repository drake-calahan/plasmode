mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-163a.mjs ../copie --json --seules=C4,C5,C6,C7,C9,D2 2>&1 | sed 's/^{/{"sonde":"163a",/' >> out/c-mut-02.jsonl
node tools/sondes/mutations-163b.mjs ../copie --json --seules=H8 2>&1 | sed 's/^{/{"sonde":"163b",/' >> out/c-mut-02.jsonl
node tools/sondes/mutations-164.mjs ../copie --json --seules=A1,A2,A3,A4,A5,A6,B4,B5,B6,D6,E4,E5,E6,E8,E9 2>&1 | sed 's/^{/{"sonde":"164",/' >> out/c-mut-02.jsonl
node tools/sondes/mutations-164.mjs ../copie --json --seules=E10,F2,F3,F6,F7,F8,F9,F10,F23 2>&1 | sed 's/^{/{"sonde":"164",/' >> out/c-mut-02.jsonl
node tools/sondes/mutations-249.mjs ../copie --json --seules=C1,C2,C3,C4,C5,C6,C7,C8,C9,C11,C12,C13 2>&1 | sed 's/^{/{"sonde":"249",/' >> out/c-mut-02.jsonl
grep -c '"prise":true' out/c-mut-02.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-02.jsonl | cut -c1-300 >> out/resume.txt
true

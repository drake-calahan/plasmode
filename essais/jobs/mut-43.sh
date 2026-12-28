mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b23.mjs ../copie --json --seules=R6,G4,G10,D3,V2,V8,V14,L5,L11,L17,C6,C12,F4,F10,H5,H11,H17,H23,H29 2>&1 | sed 's/^{/{"sonde":"t2b23",/' >> out/c-mut-43.jsonl
grep -c '"prise":true' out/c-mut-43.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-43.jsonl | cut -c1-300 >> out/resume.txt
true

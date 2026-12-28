mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b1d.mjs ../copie --json --seules=R19,R20,R21,B19,D2,D3,D4,D5,D6,D7,D8 2>&1 | sed 's/^{/{"sonde":"t2b1d",/' >> out/c-mut-19.jsonl
node tools/sondes/mutations-t2b2.mjs ../copie --json --seules=B1,B2 2>&1 | sed 's/^{/{"sonde":"t2b2",/' >> out/c-mut-19.jsonl
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=H12,H13,H14,H15,H16,H17,H24,H25,H27,F1,F2,F3,F4,B7,B8 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut-19.jsonl
node tools/sondes/mutations-t2b20.mjs ../copie --json --seules=B9,B10,B11,B12,B13,B14,B15,B16,B17,B18,B19,B20,B21,B22,B23 2>&1 | sed 's/^{/{"sonde":"t2b20",/' >> out/c-mut-19.jsonl
grep -c '"prise":true' out/c-mut-19.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-19.jsonl | cut -c1-300 >> out/resume.txt
true

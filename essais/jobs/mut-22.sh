mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=F14,L5,L6,L7,L8,L9,R10,R11,V1,V2,V3,V4,W6,W7,W8 2>&1 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-mut-22.jsonl
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=W10,W13,W14,W17,W20,W32,W37,W38,W39,W40,W41,W42,W43,W44,W45 2>&1 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-mut-22.jsonl
node tools/sondes/mutations-t2b4.mjs ../copie --json --seules=W46,W47,W48,W33,W35,W36,Z10 2>&1 | sed 's/^{/{"sonde":"t2b4",/' >> out/c-mut-22.jsonl
grep -c '"prise":true' out/c-mut-22.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-22.jsonl | cut -c1-300 >> out/resume.txt
true

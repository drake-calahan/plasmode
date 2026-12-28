mkdir -p out ../copie
tar cf - src tools tests docs package.json | (cd ../copie && tar xf -)
node tools/sondes/mutations-t2b5.mjs ../copie --json --seules=D2,D10,D11 2>&1 | sed 's/^{/{"sonde":"t2b5",/' >> out/c-mut-23.jsonl
node tools/sondes/mutations-t2b6.mjs ../copie --json --seules=R6,R7,R8,R9 2>&1 | sed 's/^{/{"sonde":"t2b6",/' >> out/c-mut-23.jsonl
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=F10,G4,G5,G20,G21,G22,I1,I2,I4,I5,I6,I7,I8,I9,I10 2>&1 | sed 's/^{/{"sonde":"t2b7",/' >> out/c-mut-23.jsonl
node tools/sondes/mutations-t2b7.mjs ../copie --json --seules=I11,I12,I13,I14,I15,J1,J2,J3,J4,J5,J7,J8,J9,I16 2>&1 | sed 's/^{/{"sonde":"t2b7",/' >> out/c-mut-23.jsonl
grep -c '"prise":true' out/c-mut-23.jsonl > out/resume.txt; grep -v '"prise":true' out/c-mut-23.jsonl | cut -c1-300 >> out/resume.txt
true

D=$(mktemp -d); git ls-files | tar -c -T - | tar -x -C $D; node tools/sondes/mutations-s1f.mjs $D --json --seules=A1,A2,A3,A4,A5,A6,A7,B1,B2,B3,B4,B5,B6,B7,B8,C1,C2 > out/c-mut-s1f-1.jsonl

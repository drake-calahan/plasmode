D=$(mktemp -d); git ls-files | tar -c -T - | tar -x -C $D; node tools/sondes/mutations-s1f.mjs $D --json --seules=C3,C4,C5,C6,C7,C8,D1,D2,D3,E1,E2,E3,E4,E5,E6,E7,E8 > out/c-mut-s1f-2.jsonl

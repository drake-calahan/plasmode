D=$(mktemp -d); git ls-files | tar -c -T - | tar -x -C $D; node tools/sondes/mutations-s1f.mjs $D --json --seules=E9,F1,F2,F3,F4,F5,F6,F7,G1,G2,G3,G4,N1,Z1,Z12,S1 > out/c-mut-s1f-3.jsonl

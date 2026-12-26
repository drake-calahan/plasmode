D=$(mktemp -d); git ls-files | tar -c -T - | tar -x -C $D; node tools/sondes/mutations-t2b4.mjs $D --json --seules=D3,D4,D5,D6,D7,L1,L2,L3,L4,L5,L6,L7,L8,L9,L10,L11,L12,L13 > out/c-mut-t2b4-6.jsonl

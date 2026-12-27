mkdir -p out
for g in $(seq 3681 3690); do for v in moyenne forte faible; do echo "$g $v"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/garde-t31.mjs $0-$0 --gardes $1 > out/p-$0-$1.txt'
cat out/p-*.txt > out/c-garde.jsonl

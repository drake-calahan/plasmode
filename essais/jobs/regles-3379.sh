export OUT=$PWD/out
for g in $(seq 3379 3384); do for j in scripte route expert ecran; do echo "$g $j"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/regles-t30.mjs $0-$0 --joueurs $1 > $OUT/p-$0-$1.txt'
cat out/p-*.txt > out/c-regles.jsonl

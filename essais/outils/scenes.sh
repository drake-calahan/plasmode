mkdir -p out; export OUT=$PWD/out
for g in $(seq $1 $2); do for p in trancher vivres attendre3 assaut; do echo "$p $g"; done; done | xargs -P 4 -L 1 bash -c 'node essais/outils/scan2.mjs $0 $1 | grep "^{" > $OUT/p-$0-$1.txt'
cat out/p-*.txt > out/c-scenes.jsonl

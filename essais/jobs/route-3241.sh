mkdir -p out; export OUT=$PWD/out
for g in $(seq 3241 3260); do for r in 6 60; do echo "$g $r"; done; done | xargs -P 4 -L 1 bash -c 'node tools/sondes/route-t31.mjs $0-$0 --regard $1 > $OUT/p-$0-$1.txt'
cat out/p-*.txt > out/c-route.jsonl

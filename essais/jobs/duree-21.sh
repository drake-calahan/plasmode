mkdir -p out
for g in $(seq 21 40); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/duree-t31.mjs {}-{} | grep -v resume > out/p-{}.txt'
cat out/p-*.txt > out/c-duree.jsonl

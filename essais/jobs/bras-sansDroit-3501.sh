mkdir -p out
for g in $(seq 3501 3520); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/bras-t31.mjs {}-{} --regle sansDroit > out/p-{}.txt'
cat out/p-*.txt > out/c-bras.jsonl

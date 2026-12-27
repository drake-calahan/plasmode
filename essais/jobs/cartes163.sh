mkdir -p out
seq 1 60 | xargs -P 4 -I{} sh -c 'node tools/sondes/cartes-163.mjs . --plans=trancher --graines={}-{} > out/p-{}.txt'
cat out/p-*.txt | grep -v resume > out/c-cartes163.jsonl

mkdir -p out
seq 571 580 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans attendre3 --graines {}-{} --json > out/b-neuf-{}.txt"; cat out/b-neuf-*.txt | grep '^{"plan"' > out/c-bras-neuf-attendre3-neuves.jsonl

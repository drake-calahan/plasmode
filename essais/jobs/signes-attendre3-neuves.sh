mkdir -p out
seq 571 580 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans attendre3 --graines {}-{} --json > out/i-{}.txt; node tools/sondes/croix-237.mjs --plans attendre3 --graines {}-{} --json > out/x-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-attendre3-neuves.jsonl; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-neuf-attendre3-neuves.jsonl

mkdir -p out
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans attendre3 --graines {}-{} --json > out/i-neuf-{}.txt"; cat out/i-neuf-*.txt | grep '^{"plan"' > out/c-signes-neuf-attendre3.jsonl
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/croix-237.mjs --plans attendre3 --graines {}-{} --json > out/x-neuf-{}.txt"; cat out/x-neuf-*.txt | grep '^{"plan"' > out/c-croix-neuf-attendre3.jsonl

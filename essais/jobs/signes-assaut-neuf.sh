mkdir -p out
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans assaut --graines {}-{} --json > out/i-neuf-{}.txt"; cat out/i-neuf-*.txt | grep '^{"plan"' > out/c-signes-neuf-assaut.jsonl
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/croix-237.mjs --plans assaut --graines {}-{} --json > out/x-neuf-{}.txt"; cat out/x-neuf-*.txt | grep '^{"plan"' > out/c-croix-neuf-assaut.jsonl

mkdir -p out
seq 1 10 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans assaut --graines {}-{} --json > out/i-{}.txt; node tools/sondes/croix-237.mjs --plans assaut --graines {}-{} --json > out/x-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-assaut-vieux.jsonl; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-neuf-assaut-vieux.jsonl

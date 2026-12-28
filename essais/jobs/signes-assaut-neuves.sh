mkdir -p out
seq 541 550 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans assaut --graines {}-{} --json > out/i-{}.txt; node tools/sondes/croix-237.mjs --plans assaut --graines {}-{} --json > out/x-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-assaut-neuves.jsonl; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-neuf-assaut-neuves.jsonl

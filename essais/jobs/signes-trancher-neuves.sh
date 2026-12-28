mkdir -p out
seq 551 560 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans trancher --graines {}-{} --json > out/i-{}.txt; node tools/sondes/croix-237.mjs --plans trancher --graines {}-{} --json > out/x-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-trancher-neuves.jsonl; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-neuf-trancher-neuves.jsonl

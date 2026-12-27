mkdir -p out
seq 561 570 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans vivres --graines {}-{} --json > out/i-{}.txt; node tools/sondes/croix-237.mjs --plans vivres --graines {}-{} --json > out/x-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-vivres-neuves.jsonl; cat out/x-*.txt | grep '^{"plan"' > out/c-croix-neuf-vivres-neuves.jsonl

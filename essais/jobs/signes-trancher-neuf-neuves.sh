mkdir -p out
seq 551 560 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans trancher --graines {}-{} --json > out/i-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-trancher-neuves.jsonl

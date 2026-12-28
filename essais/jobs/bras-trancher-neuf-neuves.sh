mkdir -p out
seq 551 560 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans trancher --graines {}-{} --json > out/b-neuf-{}.txt"; cat out/b-neuf-*.txt | grep '^{"plan"' > out/c-bras-neuf-trancher-neuves.jsonl

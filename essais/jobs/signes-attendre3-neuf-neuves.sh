mkdir -p out
seq 571 580 | xargs -P 4 -I{} bash -c "node tools/sondes/signes-204.mjs --plans attendre3 --graines {}-{} --json > out/i-{}.txt"; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-neuf-attendre3-neuves.jsonl

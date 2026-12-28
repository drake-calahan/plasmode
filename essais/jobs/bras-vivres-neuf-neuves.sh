mkdir -p out
seq 561 570 | xargs -P 4 -I{} bash -c "node tools/sondes/bras-233.mjs --plans vivres --graines {}-{} --json > out/b-neuf-{}.txt"; cat out/b-neuf-*.txt | grep '^{"plan"' > out/c-bras-neuf-vivres-neuves.jsonl

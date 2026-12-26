seq 11 20 | xargs -P 4 -I{} bash -c 'node tools/sondes/signes-204.mjs --plans vivres --graines {}-{} --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-vivres-1.jsonl

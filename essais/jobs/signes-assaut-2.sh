seq 21 30 | xargs -P 4 -I{} bash -c 'node tools/sondes/signes-204.mjs --plans assaut --graines {}-{} --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{"plan"' > out/c-signes-assaut-2.jsonl

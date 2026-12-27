seq 21 30 | xargs -P 4 -I{} bash -c 'node tools/sondes/carte-204.mjs --plans assaut --graines {}-{} --signes --json > out/i-{}.txt'; cat out/i-*.txt | grep '^{' > out/c-carte-assaut-2.jsonl

seq 301 340 | xargs -P 4 -I{} bash -c 'node tools/sondes/verite-194.mjs --graines {} --plans attendre > out/e-{}.txt'; cat out/e-*.txt > out/c-verite.jsonl

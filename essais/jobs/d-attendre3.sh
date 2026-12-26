seq 1 10 | xargs -P 4 -I{} bash -c 'node tools/sondes/dabord-194.mjs --graines {} --plans attendre3 > out/e-{}.txt'; cat out/e-*.txt > out/c-dabord.jsonl

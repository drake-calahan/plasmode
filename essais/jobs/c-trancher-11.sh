seq 11 20 | xargs -P 4 -I{} bash -c 'node tools/sondes/cartes-194.mjs --graines {} --plans trancher > out/e-{}.txt'; cat out/e-*.txt > out/c-cartes.jsonl

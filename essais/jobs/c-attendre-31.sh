seq 31 40 | xargs -P 4 -I{} bash -c 'node tools/sondes/cartes-194.mjs --graines {} --plans attendre > out/e-{}.txt'; cat out/e-*.txt > out/c-cartes.jsonl

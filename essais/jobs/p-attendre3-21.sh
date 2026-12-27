mkdir -p out; seq 21 40 | xargs -P 4 -I{} sh -c 'node essais/outils/porteurs.mjs attendre3 {} > out/p-{}.txt'; cat out/p-*.txt > out/c-porteurs.jsonl

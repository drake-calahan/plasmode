mkdir -p out; seq 1 20 | xargs -P 4 -I{} sh -c 'node essais/outils/porteurs.mjs trancher {} > out/p-{}.txt'; cat out/p-*.txt > out/c-porteurs.jsonl

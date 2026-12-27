mkdir -p out; seq 211 220 | xargs -P 4 -I{} sh -c 'node essais/outils/cherche.mjs assaut {} > out/p-{}.txt'; cat out/p-*.txt > out/c-faim.jsonl

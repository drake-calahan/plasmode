export AU_BOUT=1; for g in $(seq 31 35); do echo $g; done | xargs -P 4 -I{} bash -c 'node essais/outils/poussee2.mjs $PWD/ assaut {}-{} > out/q-{}.txt'; cat out/q-*.txt > out/c-pous-1.jsonl

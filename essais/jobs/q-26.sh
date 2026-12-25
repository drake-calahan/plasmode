export AU_BOUT=1; for g in $(seq 26 30); do echo $g; done | xargs -P 4 -I{} bash -c 'node essais/outils/poussee3.mjs $PWD/ assaut {}-{} > out/q-{}.txt'; cat out/q-*.txt > out/c-pous-5.jsonl
for g in $(seq 26 30); do echo $g; done | xargs -P 4 -I{} bash -c 'node essais/outils/cause.mjs $PWD/ assaut {}-{} > out/k-{}.txt'; cat out/k-*.txt > out/c-cause-5.jsonl

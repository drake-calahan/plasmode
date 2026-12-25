for g in $(seq 71 80); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/merci-contact-v1.mjs --graines {} --joueurs ecran --json > out/e-{}.txt'; cat out/e-*.txt > out/c-ecrant2a.jsonl

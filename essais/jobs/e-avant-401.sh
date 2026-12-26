export DROIT_NON=1
for g in $(seq 401 420); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/merci-contact-v1.mjs --graines {} --joueurs ecran --json > out/e-{}.txt'; cat out/e-*.txt > out/c-ecran-v1-avant.jsonl

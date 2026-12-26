export DROIT_J=1 DROIT_ARR=4 DROIT_OUV=1
for g in $(seq 441 460); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/merci-contact-v1.mjs --graines {} --joueurs ecran --json > out/e-{}.txt'; cat out/e-*.txt > out/c-ecran-v1-j4o.jsonl

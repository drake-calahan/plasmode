sed -i 's/tauM: 6, recyclage: 0.8 /tauM: 6, recyclage: 1 /' src/logique/parametres.js; grep -q 'recyclage: 1 }' src/logique/parametres.js || exit 1
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/branche-t2b1b.mjs --lieu contact --graines {}-{} > out/o-{}.txt'
cat out/o-*.txt | grep '"graine"' > out/c-branche1-contact-11-$(cat essais/nom).jsonl

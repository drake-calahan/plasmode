for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/branche-t2b1b.mjs --lieu contact --graines {}-{} > out/o-{}.txt'
cat out/o-*.txt | grep '"graine"' > out/c-branche08-contact-11-$(cat essais/nom).jsonl

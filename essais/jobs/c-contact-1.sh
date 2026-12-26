mkdir -p out
for g in $(seq 1 10); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/couture-t2b1b.mjs --lieu contact --graines {}-{} > out/o-{}.txt'; cat out/o-*.txt | grep '"graine"' > out/c-couture-contact-1-$(cat essais/nom).jsonl

mkdir -p out
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/couture-t2b1b.mjs --lieu detour --graines {}-{} > out/o-{}.txt'; cat out/o-*.txt | grep '"graine"' > out/c-couture-detour-11-$(cat essais/nom).jsonl

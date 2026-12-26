mkdir -p out
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/route-s1.mjs --fourche --lieu lampe --graines {}-{} --options sans,est,tour,libre,attend,ouest,fil --json > out/o-{}.txt'
cat out/o-*.txt | grep '"graine"' > out/c-fourche-lampe-11-$(cat essais/nom).jsonl

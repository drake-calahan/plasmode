mkdir -p out
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/route-s1.mjs --fourche --lieu detour --graines {}-{} --options sans,est,ouest --json > out/o-{}.txt'
cat out/o-*.txt | grep '"graine"' > out/c-fourche-detour-11-$(cat essais/nom).jsonl

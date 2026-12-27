mkdir -p out; git fetch -q --depth 1 origin 3333e0ca2917fac1b12125bd027ef8063dad6501; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
for g in $(seq 11 20); do echo $g; done | xargs -P 4 -I{} bash -c 'node tools/sondes/journaux-lieux.mjs /tmp/avant . --graines={}-{} --lieux=contact > out/p-{}.txt'
cat out/p-*.txt > out/c-ident.jsonl

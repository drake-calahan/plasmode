mkdir -p out; git fetch -q --depth 1 origin cd6b2c673606e51c652ef9dc25f9a6e3b204e27d; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
node tools/sondes/cout-melee.mjs /tmp/avant . --graines=1-3 --essais=8 > out/c-cout.jsonl

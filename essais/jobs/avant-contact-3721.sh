mkdir -p out; git fetch -q --depth 1 origin 3333e0ca2917fac1b12125bd027ef8063dad6501; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
node tools/sondes/rendre-t32.mjs contact 3721-3740 --racine /tmp/avant > out/c-ravant.jsonl

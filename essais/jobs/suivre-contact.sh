mkdir -p out; git fetch -q --depth 1 origin 3333e0ca2917fac1b12125bd027ef8063dad6501; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
(cd /tmp/avant && node tools/sondes/plans-contact.mjs --graines 1-40 --plans ordres,vivres) > /tmp/a.jsonl & node tools/sondes/plans-contact.mjs --graines 1-40 --plans ordres,vivres > /tmp/b.jsonl; wait
sed 's/^/{"jeu":"avant","l":/; s/$/}/' /tmp/a.jsonl > out/c-suivre.jsonl; sed 's/^/{"jeu":"apres","l":/; s/$/}/' /tmp/b.jsonl >> out/c-suivre.jsonl

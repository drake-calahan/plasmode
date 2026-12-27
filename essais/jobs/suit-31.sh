mkdir -p out; git fetch -q --depth 1 origin cd6b2c673606e51c652ef9dc25f9a6e3b204e27d; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
(cd /tmp/avant && node tools/sondes/plans-contact.mjs --graines 31-40 --plans vivres --suit) > /tmp/a.jsonl & node tools/sondes/plans-contact.mjs --graines 31-40 --plans vivres --suit > /tmp/b.jsonl; wait
sed 's/^/{"jeu":"avant","l":/; s/$/}/' /tmp/a.jsonl > out/c-suivre.jsonl; sed 's/^/{"jeu":"apres","l":/; s/$/}/' /tmp/b.jsonl >> out/c-suivre.jsonl

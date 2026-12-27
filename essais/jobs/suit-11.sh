mkdir -p out; git fetch -q --depth 1 origin 6b858f0605aa99d085c83b78cd9c7cb97c936bd8; mkdir -p /tmp/avant; git archive FETCH_HEAD src tools tests package.json | tar -x -C /tmp/avant
(cd /tmp/avant && node tools/sondes/plans-contact.mjs --graines 11-20 --plans vivres --suit) > /tmp/a.jsonl & node tools/sondes/plans-contact.mjs --graines 11-20 --plans vivres --suit > /tmp/b.jsonl; wait
sed 's/^/{"jeu":"avant","l":/; s/$/}/' /tmp/a.jsonl > out/c-suivre.jsonl; sed 's/^/{"jeu":"apres","l":/; s/$/}/' /tmp/b.jsonl >> out/c-suivre.jsonl

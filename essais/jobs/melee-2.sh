mkdir -p out; git fetch -q --depth 1 origin v2 && git worktree add -q -f /tmp/avant FETCH_HEAD
# la scène avec le lieu d'aujourd'hui, où [Hâter] est ouvert : les plaies touchées se cherchent
cp src/logique/lieux/contact.json /tmp/avant/src/logique/lieux/contact.json
node tools/sondes/cout-melee.mjs /tmp/avant $PWD --graines=1-3 --essais=12 > out/melee.txt 2>&1; tail -4 out/melee.txt

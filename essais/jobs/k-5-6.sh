git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
node essais/outils/campagne.mjs /tmp/base 5 5 base > out/c-camp-base-5.jsonl &
node essais/outils/campagne.mjs /tmp/base 6 6 base > out/c-camp-base-6.jsonl &
node essais/outils/campagne.mjs . 5 5 corrige > out/c-camp-corrige-5.jsonl &
node essais/outils/campagne.mjs . 6 6 corrige > out/c-camp-corrige-6.jsonl &
wait

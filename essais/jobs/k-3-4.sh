git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
node essais/outils/campagne.mjs /tmp/base 3 3 base > out/c-camp-base-3.jsonl &
node essais/outils/campagne.mjs /tmp/base 4 4 base > out/c-camp-base-4.jsonl &
node essais/outils/campagne.mjs . 3 3 corrige > out/c-camp-corrige-3.jsonl &
node essais/outils/campagne.mjs . 4 4 corrige > out/c-camp-corrige-4.jsonl &
wait

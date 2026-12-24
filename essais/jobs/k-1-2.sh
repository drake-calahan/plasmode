git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
node essais/outils/campagne.mjs /tmp/base 1 1 base > out/c-camp-base-1.jsonl &
node essais/outils/campagne.mjs /tmp/base 2 2 base > out/c-camp-base-2.jsonl &
node essais/outils/campagne.mjs . 1 1 corrige > out/c-camp-corrige-1.jsonl &
node essais/outils/campagne.mjs . 2 2 corrige > out/c-camp-corrige-2.jsonl &
wait

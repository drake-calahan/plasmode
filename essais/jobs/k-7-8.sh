git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
node essais/outils/campagne.mjs /tmp/base 7 7 base > out/c-camp-base-7.jsonl &
node essais/outils/campagne.mjs /tmp/base 8 8 base > out/c-camp-base-8.jsonl &
node essais/outils/campagne.mjs . 7 7 corrige > out/c-camp-corrige-7.jsonl &
node essais/outils/campagne.mjs . 8 8 corrige > out/c-camp-corrige-8.jsonl &
wait

git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
node essais/outils/campagne.mjs /tmp/base 9 9 base > out/c-camp-base-9.jsonl &
node essais/outils/campagne.mjs /tmp/base 10 10 base > out/c-camp-base-10.jsonl &
node essais/outils/campagne.mjs . 9 9 corrige > out/c-camp-corrige-9.jsonl &
node essais/outils/campagne.mjs . 10 10 corrige > out/c-camp-corrige-10.jsonl &
wait

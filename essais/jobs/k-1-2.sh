git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 1 --jusqua contact) > "$PWD/out/c-camp-base-1.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 1 --jusqua contact > out/c-camp-corrige-1.jsonl &
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 2 --jusqua contact) > "$PWD/out/c-camp-base-2.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 2 --jusqua contact > out/c-camp-corrige-2.jsonl &
wait

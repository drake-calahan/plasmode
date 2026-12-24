git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 3 --jusqua contact) > "$PWD/out/c-camp-base-3.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 3 --jusqua contact > out/c-camp-corrige-3.jsonl &
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 4 --jusqua contact) > "$PWD/out/c-camp-base-4.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 4 --jusqua contact > out/c-camp-corrige-4.jsonl &
wait

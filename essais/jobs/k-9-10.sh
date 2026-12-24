git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 9 --jusqua contact) > "$PWD/out/c-camp-base-9.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 9 --jusqua contact > out/c-camp-corrige-9.jsonl &
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 10 --jusqua contact) > "$PWD/out/c-camp-base-10.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 10 --jusqua contact > out/c-camp-corrige-10.jsonl &
wait

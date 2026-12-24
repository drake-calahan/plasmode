git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 5 --jusqua contact) > "$PWD/out/c-camp-base-5.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 5 --jusqua contact > out/c-camp-corrige-5.jsonl &
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 6 --jusqua contact) > "$PWD/out/c-camp-base-6.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 6 --jusqua contact > out/c-camp-corrige-6.jsonl &
wait

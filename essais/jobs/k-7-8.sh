git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 7 --jusqua contact) > "$PWD/out/c-camp-base-7.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 7 --jusqua contact > out/c-camp-corrige-7.jsonl &
(cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine 8 --jusqua contact) > "$PWD/out/c-camp-base-8.jsonl" &
node tools/sondes/campagne-s1.mjs --graine 8 --jusqua contact > out/c-camp-corrige-8.jsonl &
wait

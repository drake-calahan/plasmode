git fetch -q --depth 1 origin 014453364d078af3125d8c99162dcd0797f461ae && git worktree add -q --detach /tmp/base FETCH_HEAD
for g in 9 10; do node tools/sondes/campagne-s1.mjs --graine $g --jusqua contact > out/c-camp-tete-$g.jsonl & (cd /tmp/base && node tools/sondes/campagne-s1.mjs --graine $g --jusqua contact) > out/c-camp-base-$g.jsonl & done
wait

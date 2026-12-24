git fetch --depth 1 origin 78f64db1cbc8ab13c8a8cacaeed2ed010921e8dd; git worktree add --detach ../avant 78f64db1cbc8ab13c8a8cacaeed2ed010921e8dd > /dev/null 2>&1
A=$(cd ../avant && pwd); printf '%s\n' "detour 1" "detour 2" "contact 1" "contact 2" | xargs -P 4 -L 1 sh -c "node essais/contre-b/alea.mjs $A \$0 \$1 60 out/c-avant-\$0-\$1.jsonl"

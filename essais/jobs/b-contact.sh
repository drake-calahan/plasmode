git fetch --depth 1 origin 78f64db1cbc8ab13c8a8cacaeed2ed010921e8dd; git worktree add --detach ../avant 78f64db1cbc8ab13c8a8cacaeed2ed010921e8dd > /dev/null 2>&1
A=$(cd ../avant && pwd); printf '%s\n' 1 2 3 4 | xargs -P 4 -I{} node essais/contre-b/alea.mjs $A contact {} 60 out/c-avant-contact-{}.jsonl

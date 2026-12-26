mkdir -p out; git worktree add -q --detach ../copie HEAD
l=$(node tools/sondes/mutations-t2b3a.mjs . --verifier --json | node -e 'const l=require("fs").readFileSync(0,"utf8").trim().split("\n").map(x=>JSON.parse(x).id); console.log(l.filter((_, i) => i >= 60 && i % 12 === 10).join(","))')
node tools/sondes/mutations-t2b3a.mjs ../copie --json --seules=$l > out/c-mut.jsonl || true
wc -l out/c-mut.jsonl

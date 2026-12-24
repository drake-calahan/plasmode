for g in 1 2 3 4; do echo $g; done | xargs -P 4 -I{} node essais/contre-b/alea.mjs "$PWD" detour {} 60 out/c-alea-detour-{}.jsonl

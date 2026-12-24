printf '%s\n' 1 2 3 4 | xargs -P 4 -I{} node essais/contre-b/alea.mjs "$PWD" dedale {} 60 out/c-alea-dedale-{}.jsonl

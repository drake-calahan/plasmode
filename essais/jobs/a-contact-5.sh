printf '%s\n' 5 6 7 8 | xargs -P 4 -I{} node essais/contre-b/alea.mjs "$PWD" contact {} 60 out/c-alea-contact-{}.jsonl

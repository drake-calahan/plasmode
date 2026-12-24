printf '%s\n' attendre vivres trancher assaut attendre3 | xargs -P 4 -I P sh -c 'node tools/sondes/plans-contact.mjs --graines 16-20 --plans P > out/c-plans-marche-P-16-20.jsonl'

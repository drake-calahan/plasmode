printf '%s\n' attendre vivres trancher assaut attendre3 | xargs -P 4 -I P sh -c 'node tools/sondes/plans-contact.mjs --graines 11-15 --plans P > out/c-plans-marche-P-11-15.jsonl'

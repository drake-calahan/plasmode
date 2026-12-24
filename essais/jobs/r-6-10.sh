printf '%s\n' attendre vivres trancher assaut attendre3 | xargs -P 4 -I P sh -c 'node tools/sondes/plans-contact.mjs --graines 6-10 --plans P > out/c-plans-P-6-10.jsonl'

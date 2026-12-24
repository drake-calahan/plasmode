printf '%s\n' attendre vivres trancher assaut attendre3 | xargs -P 4 -I P sh -c 'node tools/sondes/plans-contact.mjs --graines 11-15 --plans P > out/c-plans-marche-P-11-15.jsonl'
sed -i 's/"conduite": 1,/"conduite": 1, "coeurFixe": 1,/' src/logique/lieux/contact.json; grep -c coeurFixe src/logique/lieux/contact.json
printf '%s\n' attendre vivres trancher assaut attendre3 | xargs -P 4 -I P sh -c 'node tools/sondes/plans-contact.mjs --graines 11-15 --plans P > out/c-plans-fixe-P-11-15.jsonl'

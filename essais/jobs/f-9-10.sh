node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 9-10 --joueurs scripte --json > out/c-fixe-s-9-10.jsonl &
node tools/sondes/coeur-fixe-s1.mjs --lieux contact --graines 9-10 --joueurs ecran --json > out/c-fixe-e-9-10.jsonl &
node tools/arene.mjs --critere J2-38 --lieu contact --variante scripte --graines 9-10 > out/c-j238-contact-9-10.jsonl &
node tools/arene.mjs --critere J2-38 --lieu lampe --variante scripte --graines 9-10 > out/c-j238-lampe-9-10.jsonl &
wait
node tools/arene.mjs --critere J2-38 --lieu detour --variante scripte --graines 9-10 > out/c-j238-detour-9-10.jsonl

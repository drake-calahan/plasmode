node tools/sondes/relier-s1.mjs --longueurs --lieux contact --graines 9-10 --sortie out/c-longueurs-contact-9-10.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --tenue --variante 1 --detour 1 --lieux detour --graines 9-10 --sortie out/c-tenue-1-1-detour-9-10.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --tenue --variante 2 --detour 1 --lieux detour --graines 9-10 --sortie out/c-tenue-2-1-detour-9-10.jsonl > /dev/null &
wait

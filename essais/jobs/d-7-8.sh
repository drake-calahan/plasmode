node tools/sondes/relier-s1.mjs --longueurs --lieux contact --graines 7-8 --sortie out/c-longueurs-contact-7-8.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --tenue --variante 1 --detour 1 --lieux detour --graines 7-8 --sortie out/c-tenue-1-1-detour-7-8.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --tenue --variante 2 --detour 1 --lieux detour --graines 7-8 --sortie out/c-tenue-2-1-detour-7-8.jsonl > /dev/null &
wait

node tools/sondes/relier-s1.mjs --longueurs --lieux detour --graines 1-5 --sortie out/c-long-detour-1.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --longueurs --lieux detour --graines 6-10 --sortie out/c-long-detour-2.jsonl > /dev/null &
wait

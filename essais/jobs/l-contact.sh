node tools/sondes/relier-s1.mjs --longueurs --lieux contact --graines 1-5 --sortie out/c-long-contact-1.jsonl > /dev/null &
node tools/sondes/relier-s1.mjs --longueurs --lieux contact --graines 6-10 --sortie out/c-long-contact-2.jsonl > /dev/null &
wait

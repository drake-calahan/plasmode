node tools/sondes/coeur-presse-s1.mjs --graines 5-6 --joueurs scripte,attendre,vivres --sortie out/c-presse-a-5-6.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --graines 5-6 --joueurs attendre3,trancher,assaut --sortie out/c-presse-b-5-6.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 5-6 --joueurs attendre,attendre3 --sortie out/c-expose-a-5-6.jsonl > /dev/null &
node tools/sondes/coeur-presse-s1.mjs --expose --graines 5-6 --joueurs vivres,trancher,assaut --sortie out/c-expose-b-5-6.jsonl > /dev/null &
wait

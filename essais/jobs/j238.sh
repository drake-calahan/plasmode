bash essais/outils/tranche.sh J2-38 detour scripte 1 10
node tools/sondes/attentes-t2b12.mjs neuf 45-45 > out/c-neuf.jsonl
bash essais/outils/par4.sh attentes 3001 3008 node tools/sondes/attentes-t2b12.mjs detour,detour-relie,detour-recoud,detour-routes,detour-regarde G-G

# tic.sh <graines> <essais> : le tic en mêlée, la tête réunie contre la version en ligne, tour à tour dans le même processus ; rien d'autre sur la machine
R=$(cat essais/base); git fetch -q --depth 1 origin $R && git worktree add -q --detach ../base $R; nproc; uptime
node tools/sondes/cout-melee.mjs ../base . --graines=$1 --essais=$2 > out/c-tic.jsonl; uptime

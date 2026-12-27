C=acd114e6033166971811772b253fb796a30f9154
git fetch -q --depth 1 origin $C && mkdir -p /tmp/autre && git archive FETCH_HEAD | tar -x -C /tmp/autre || exit 1
node essais/outils/tirage-235.mjs /tmp/autre out/c-ouv-tirage.jsonl 8

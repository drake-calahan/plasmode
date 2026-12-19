#!/bin/bash
# lot C0 : seconde série entrelacée (garde de la voie 3 : charge > 3), puis J3-105 au conteneur et J4-14 (a)
cd /home/user/plasmode-j4
R=docs/v2/j4/c0
echo "== série 2 $(date -u +%T)"; nice -n 19 node tools/cout-c0.mjs --serie --base /home/user/c0-base-61ab479 --sonde /home/user/c0-sonde-61ab479 --essais 5 --releve $R/serie-2.jsonl > /dev/null; echo "code $?"
echo "== fil 5000 K3 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 5000 --executions 5 > $R/fil-5000-k3.json; echo "code $?"
echo "== fil 7000 K3 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --fil --scene grandCorps --K 3 --cellules 7000 --executions 5 > $R/fil-7000-k3.json; echo "code $?"
echo "== j1 K3 5000 $(date -u +%T)"; nice -n 19 node tools/perf.mjs --j1 --K 3 --cellules 5000 --executions 5 > $R/j1-k3-5000.json; echo "code $?"
echo "== fin $(date -u +%T)"

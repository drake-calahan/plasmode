# Une tâche de la tâche T2 : patchs (patch-t2.py), puis une tranche de l'arène (essais/outils/tranche.sh) ; les relevés
# sont renommés c-<PREFIXE>-… pour qu'aucune clé ne se mêle à celle d'une autre tâche.
#   PREFIXE=avant AVANT_TOUCHER=1 bash essais/outils/arene-t2.sh J2-32 lampe expert 1 100
set -e
python3 essais/outils/patch-t2.py src
code=0; bash essais/outils/tranche.sh "$@" || code=$?
if [ -n "$PREFIXE" ]; then for f in out/c-*.jsonl; do mv "$f" "out/c-$PREFIXE-${f#out/c-}"; done; fi
exit $code

# Une tâche des essais de la seconde partie de la passe de conception de l'acte I (branche essais/acte1-b) : patchs par
# variables (patch-acte1b.py, puis patch-lampe3.py), puis une tranche de tools/arene.mjs (tranche.sh) ou de la fourche
# (fourche.sh). Les variables viennent de la ligne de la tâche.
#   bash essais/outils/tache-acte1b.sh arene CRITERE LIEU VARIANTE A B   |   bash essais/outils/tache-acte1b.sh fourche LIEU A B
set -e
python3 essais/outils/patch-acte1b.py src
python3 essais/outils/patch-lampe3.py src
k=$1; shift
if [ "$k" = fourche ]; then bash essais/outils/fourche.sh "$@"; else bash essais/outils/tranche.sh "$@"; fi

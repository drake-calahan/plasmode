# Écrit les tâches d'une vague (essais/jobs/<vague>-<essai>-<critère>-<lieu>-<variante>-<a>-<b>.sh), une par tranche de T
# graines (25 par défaut) :
#   jobs-acte1b.sh <vague> <essai> "<variables>" <critère> <lieu> <variante> <a> <b> [T]
#   (critère « J2-35 » : la fourche, variante ignorée ; critère « lampe » : tools/verif-lampe.mjs, bras = variante, une
#    tâche pour toutes les graines, en 4 tranches, par essais/outils/lampe3.sh)
v=$1; e=$2; vars=$3; c=$4; l=$5; var=$6; a=$7; b=$8; T=${9:-25}; mkdir -p essais/jobs
if [ "$c" = lampe ]; then
  f=essais/jobs/$v-$e-lampe-$var-$a-$b.sh
  printf '# %s\n%s python3 essais/outils/patch-acte1b.py src\n%s GRAINES=%s-%s VARIANTE=%s bash essais/outils/lampe3.sh %s-%s\n' "$(basename $f .sh)" "$vars" "$vars" "$a" "$b" "$var" "$v" "$e" > $f; exit 0
fi
for ((x = a; x <= b; x += T)); do y=$((x + T - 1)); [ $y -gt $b ] && y=$b
  if [ "$c" = J2-35 ]; then f=essais/jobs/$v-$e-J2-35-$l-$x-$y.sh; printf '# %s\n%s bash essais/outils/tache-acte1b.sh fourche %s %s %s\n' "$(basename $f .sh)" "$vars" "$l" "$x" "$y" > $f
  else f=essais/jobs/$v-$e-$c-$l-$var-$x-$y.sh; printf '# %s\n%s bash essais/outils/tache-acte1b.sh arene %s %s %s %s %s\n' "$(basename $f .sh)" "$vars" "$c" "$l" "$var" "$x" "$y" > $f; fi
done

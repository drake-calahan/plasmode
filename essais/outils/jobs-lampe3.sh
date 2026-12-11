# Écrit les tâches d'une vague (essais/jobs/<vague>-<variante>-<bras>.sh) : jobs-lampe3.sh <vague> <graines> <variante> "<variables>" [bras...]
# (bras par défaut : complet sansParade ruee force0 prive ; « campagne » : la campagne de la graine 3).
v=$1; g=$2; nom=$3; vars=$4; shift 4
bras=${*:-complet sansParade ruee force0 prive}; mkdir -p essais/jobs
for b in $bras; do
  f=essais/jobs/$v-$nom-$b.sh
  if [ "$b" = campagne ]; then printf '# %s\n%s GRAINE=3 bash essais/outils/campagne3.sh %s-%s\n' "$v-$nom-$b" "$vars" "$v" "$nom" > $f
  else printf '# %s\n%s GRAINES=%s VARIANTE=%s bash essais/outils/lampe3.sh %s-%s\n' "$v-$nom-$b" "$vars" "$g" "$b" "$v" "$nom" > $f; fi
done

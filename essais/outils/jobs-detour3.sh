# Écrit une tâche d'une vague des essais E-D (essais/jobs/<vague>-<essai>[-<suite>].sh) :
#   jobs-detour3.sh <vague> <essai> "<variables>" "<cas>…" [suite]
# Un cas : « CRITERE:LIEU:VARIANTE:A-B » (tools/arene.mjs, tranches de 5 graines, 4 à la fois), « campagne:G » (la campagne
# de la graine G par tools/journaux-j2.mjs, une ligne par lieu), « sonde:G » (essais/outils/sonde-contact.mjs --campagne G)
# ou « sondeg:G » (la même à la graine de lieu G, sans campagne).
v=$1; e=$2; vars=$3; cas=$4; s=${5:+-$5}; mkdir -p essais/jobs
f=essais/jobs/$v-$e$s.sh
printf '# %s\n%s bash essais/outils/tache-detour3.sh %s %s\n' "$v-$e$s" "$vars" "$e" "$cas" > $f

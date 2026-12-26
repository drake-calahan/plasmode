# écrit essais/jobs/ : bash essais/outils/table.sh A B "ouvertures" "plans" [suffixe]
for o in $3; do for p in $4; do echo "bash essais/outils/ouv.sh $o $p $1 $2" > essais/jobs/$o-$p$5.sh; done; done

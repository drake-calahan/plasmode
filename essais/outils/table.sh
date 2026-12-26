# écrit essais/jobs/ : bash essais/outils/table.sh A B "ouvertures" "plans" [lieu] [nom] [roue]
for o in $3; do for p in $4; do echo "bash essais/outils/ouv.sh $o $p $1 $2 '$5' '$6' '$7'" > essais/jobs/$o$6-$p.sh; done; done

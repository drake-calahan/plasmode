for x in 'l1 D83e' 's1c C5' 's2c2 V10'; do set -- $x; rm -rf ../m0; bash essais/outils/mutations.sh mutations-$1 0 1 "^$2$"; rm -f out/m-*; done

export SURCOUCHE='reunion-10 aveugle'
for o in proche hasard; do bash essais/outils/r6.sh 3376283a8656f5b520c7e31537fe9964c7cc96df av+trancher+$o 501 600 plans-contact.mjs --plans trancher --suit --aveugle $o; done

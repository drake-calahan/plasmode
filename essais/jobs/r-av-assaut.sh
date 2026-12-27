export SURCOUCHE=sonde-224
for o in proche hasard; do bash essais/outils/r6.sh 78a12265299541bbf3a8ad181cabd10ac1aeea7b av+assaut+$o 501 600 plans-contact.mjs --plans assaut --suit --aveugle $o; done

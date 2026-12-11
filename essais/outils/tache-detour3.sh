# Une tâche des essais E-D du J3 (branche essais/detour-3) : patchs par variables (patch-acte1b.py : RENDRE ;
# patch-lampe3.py : S8S ; patch-detour3.py : F3P, DUREES, FIN_CONTACT, PGARDE), puis ses cas (voir jobs-detour3.sh).
# Relevés : out/c-<essai>~<critère>~<lieu>~<variante>~<a>-<b>.jsonl (une ligne par partie), out/c-<essai>~campagne~<g>.jsonl,
# out/c-<essai>~sonde~<g>.jsonl, out/c-<essai>~sondeg~<g>.jsonl ; résumé dans out/resume.txt. essais.yml imprime chaque ligne en « @@ <fichier> <json> ».
#   VARIABLES bash essais/outils/tache-detour3.sh ESSAI CAS…
set -e
python3 essais/outils/patch-acte1b.py src
python3 essais/outils/patch-lampe3.py src
python3 essais/outils/patch-detour3.py src
nproc; uptime
e=$1; shift; : > out/file.txt
for c in "$@"; do
  IFS=: read -r k l v g <<< "$c"
  if [ "$k" = campagne ] || [ "$k" = sonde ] || [ "$k" = sondeg ]; then echo "$k $l" >> out/file.txt; continue; fi
  A=${g%-*}; B=${g#*-}
  for ((x = A; x <= B; x += 5)); do y=$((x + 4)); [ $y -gt $B ] && y=$B; echo "$k $l $v $x $y" >> out/file.txt; done
done
E=$e xargs -P 4 -L 1 bash -c '
  if [ "$0" = campagne ]; then
    node tools/journaux-j2.mjs --campagne --graine $1 --sortie out/camp-$1.json > out/l-camp-$1.log 2>&1 || echo "echec campagne $1"
    node -e "const d=JSON.parse(require(\"fs\").readFileSync(\"out/camp-$1.json\",\"utf8\"));for(const b of d.lieux)console.log(JSON.stringify({critere:\"campagne\",campagne:d.campagne,lieu:b.lieu,graine:b.graine,issue:b.issue,ticGagne:b.ticGagne,empreinteFin:b.empreinteFin,gagne:b.issue.etat===\"gagne\"}))" > out/c-$E~campagne~$1.jsonl || true
  elif [ "$0" = sonde ]; then
    node essais/outils/sonde-contact.mjs --campagne $1 > out/c-$E~sonde~$1.jsonl 2> out/l-sonde-$1.log || echo "echec sonde $1"
  elif [ "$0" = sondeg ]; then
    node essais/outils/sonde-contact.mjs --graine $1 > out/c-$E~sondeg~$1.jsonl 2> out/l-sondeg-$1.log || echo "echec sondeg $1"
  else
    node tools/arene.mjs --critere $0 --lieu $1 --variante $2 --graines $3-$4 --sortie "out/c-$E~$0~$1~$2~$3-$4.jsonl" > out/l-$0-$1-$2-$3-$4.log 2>&1 || echo "echec $0 $1 $2 $3-$4"
  fi' < out/file.txt
uptime
cat out/c-*.jsonl | grep -v '"resume"' | node essais/outils/resume.cjs "$e" > out/resume.txt || true
cat out/resume.txt

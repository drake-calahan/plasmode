# Une tâche des essais de la tâche T5 du J3 (décision 72 ; branche essais/contact-t5-2026-12-12, jamais fusionnée), reprise
# de essais/outils/tache-contact.sh de la tâche T4 (branche essais/contact-2026-12-11) sans la variable POLITIQUE : le
# Scripté de Premier contact est celui de j3, qui porte P1 (décision 72).
# Variable (dans la copie de la tâche, jamais commise dans src/) :
#   FIN_CONTACT=t  fin datée de Premier contact (contact.json "fin" : 7 200 sur j3 avant la décision 72).
# Cas : « CRITERE:LIEU:VARIANTE:A-B » (tools/arene.mjs, tranches de 5 graines, 4 processus) ou « campagne:G » (la campagne
# de la graine G par tools/journaux-j2.mjs, une ligne par lieu joué). Relevés : out/c-<essai>~<critère>~<lieu>~<variante>~<a>-<b>.jsonl
# et out/c-<essai>~campagne~<g>.jsonl ; résumé dans out/resume.txt ; essais.yml les imprime en « @@ <fichier> <json> ».
#   VARIABLES bash essais/outils/tache-contact.sh ESSAI CAS…
set -e
if [ -n "$FIN_CONTACT" ]; then
  node -e 'const f="src/logique/lieux/contact.json",fs=require("fs"),j=JSON.parse(fs.readFileSync(f,"utf8"));j.fin=Number(process.env.FIN_CONTACT);fs.writeFileSync(f,JSON.stringify(j,null,2))'
fi
echo "essai $1 : fin $(node -e 'console.log(JSON.parse(require("fs").readFileSync("src/logique/lieux/contact.json","utf8")).fin)') ; Scripté de j3 (P1, décision 72) ; tête $(git rev-parse --short HEAD)"
nproc; uptime
e=$1; shift; : > out/file.txt
for c in "$@"; do
  IFS=: read -r k l v g <<< "$c"
  if [ "$k" = campagne ]; then echo "$k $l" >> out/file.txt; continue; fi
  A=${g%-*}; B=${g#*-}
  for ((x = A; x <= B; x += 5)); do y=$((x + 4)); [ $y -gt $B ] && y=$B; echo "$k $l $v $x $y" >> out/file.txt; done
done
E=$e xargs -P 4 -L 1 bash -c '
  if [ "$0" = campagne ]; then
    node tools/journaux-j2.mjs --campagne --graine $1 --sortie out/camp-$1.json > out/l-camp-$1.log 2>&1 || echo "echec campagne $1"
    node -e "const d=JSON.parse(require(\"fs\").readFileSync(\"out/camp-$1.json\",\"utf8\"));for(const b of d.lieux)console.log(JSON.stringify({critere:\"campagne\",campagne:d.campagne,lieu:b.lieu,graine:b.graine,issue:b.issue,ticGagne:b.ticGagne,empreinteFin:b.empreinteFin,gagne:b.issue.etat===\"gagne\"}))" > out/c-$E~campagne~$1.jsonl || true
  else
    node tools/arene.mjs --critere $0 --lieu $1 --variante $2 --graines $3-$4 --sortie "out/c-$E~$0~$1~$2~$3-$4.jsonl" > out/l-$0-$1-$2-$3-$4.log 2>&1 || echo "echec $0 $1 $2 $3-$4"
  fi' < out/file.txt
uptime
cat out/c-*.jsonl | grep -v '"resume"' | node essais/outils/resume.cjs "$e" > out/resume.txt || true
cat out/resume.txt

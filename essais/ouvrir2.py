# Carmin d'essai : Tenir ouvert ET le service relatif des autres lieux (sans lui, epingleDe est nul et la règle 259 ne peut rien) ; le lieu publié n'a ni l'un ni l'autre
import re
f='src/logique/lieux/carmin.json'; t=open(f).read(); n=re.sub(r'("aides": \[\s*"rendre", "garde", "exprimer", "ambition")',r'\1, "tenir"',t); assert n!=t
k=re.sub(r'"pousseChoisie": 1',r'"service": "relatif", "usure": 300, "pousseChoisie": 1',n,count=1); assert k!=n; open(f,'w').write(k)

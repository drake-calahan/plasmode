# ouvre Tenir à Carmin (l'essai seulement : le lieu publié ne l'ouvre pas)
import re,sys
f='src/logique/lieux/carmin.json'; t=open(f).read(); n=re.sub(r'("aides": \[\s*"rendre", "garde", "exprimer", "ambition")',r'\1, "tenir"',t); assert n!=t; open(f,'w').write(n)

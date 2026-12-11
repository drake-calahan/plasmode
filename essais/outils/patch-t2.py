# Patchs de la tâche T2 du J3 (branche essais/t2-2026-12-11), par variables d'environnement, sur la copie jetable :
#   AVANT_TOUCHER=1 : l'expert d'avant la décision 63 (estimerTenir ignore « toucher » ; l'objectif le demande toujours) ;
#   SANS_R1=1       : estimerRelie sans la pénalité R1 de la décision 64 (c) ;
#   EXPL=r          : rayon des exploratrices qui révèlent un gisement sansTache (16 au code de j3).
import os, sys
src = sys.argv[1]
def remplacer(chemin, a, b):
    p = os.path.join(src, chemin); s = open(p, encoding='utf8').read()
    if s.count(a) != 1: raise SystemExit(f'patch-t2 : {a!r} trouvé {s.count(a)} fois dans {chemin}')
    open(p, 'w', encoding='utf8').write(s.replace(a, b)); print(f'patch-t2 : {chemin} : {a!r} -> {b!r}')
if os.environ.get('AVANT_TOUCHER') == '1':
    remplacer('logique/lieux/objectifs.js', 'if (ob.toucher === undefined || L.etatObjectif.touche === 1) return a;', 'return a;')
if os.environ.get('SANS_R1') == '1':
    remplacer('logique/lieux/objectifs.js', 'return estimerRelieSans(monde, L, ob, o, c, H) - pen;', 'return estimerRelieSans(monde, L, ob, o, c, H);')
if os.environ.get('EXPL'):
    remplacer('logique/sol.js', 'export const RAYON_EXPLORATRICE = 16;', f"export const RAYON_EXPLORATRICE = {int(os.environ['EXPL'])};")

# Patchs d'essai de la tâche E-D du J3 (cahier du J3, § 0.9, décision 64 b et h ; branche essais/detour-3, jamais
# fusionnée), sur le code de j3 (1affc02). Appliqué à la copie de la tâche (src/ en argument, tools/ depuis le dossier
# courant), jamais commis dans src/.
# Variables d'environnement (aucune : src/ ne change pas ; seule la mesure ci-dessous entre dans tools/arene-j2.mjs) :
#   F3P=x,y          F3 du Détour (gisement 3 du lieu, même quantité, même richesse, donc même tache) déplacé en (x, y).
#   DUREES=a,b       une durée par fenêtre de l'objectif relie du Détour : detour.json porte "duree": [a, b] ; la dernière
#                    évaluation de la fenêtre k est t_p(k) + duree[k] (arrondie au multiple de 10 inférieur). Règle neuve
#                    (la décision 87 b écrit une seule durée) : à la décision du directeur avant tout code.
#   FIN_CONTACT=t    fin datée de Premier contact (contact.json "fin" : 7 200).
#   PGARDE=t         PARADE.garde du Scripté du Détour (tics après une coupe où un jeton reste gardé et où Rendre attend ;
#                    900, la durée de la fenêtre de la décision 87).
#   SANSPARADE=1     le Scripté du Détour sans la parade de la décision 87 d (aucun jeton gardé, étape 2 ter sautée) :
#                    diagnostic seulement (la parade tient-elle lieu de cran ?), jamais une variante proposée.
# Toujours (mesure) : dans les parties du Scripté du Détour (J2-38) et des variantes de J2-41, `f3.tenus` (intervalles
# [a, b] des évaluations, tics multiples de 10, où F3 est tenu au sens de l'objectif) et `f3.dernier` (dernière
# évaluation relevée) : le Scripté ne lit pas l'objectif, ses fenêtres d'une autre durée se relisent sur ces intervalles
# (essais/outils/bilan-detour3.mjs).
import os, sys, json
d = sys.argv[1]
E = lambda k, v='': os.environ.get(k, v)
def sub(p, a, b):
    s = open(p).read()
    if s.count(a) != 1: raise SystemExit(f'patch introuvable dans {p} ({s.count(a)} fois) : {a[:70]}')
    open(p, 'w').write(s.replace(a, b))

# -- mesure (toujours)
sub('tools/arene-j2.mjs', "        tous5400_5519: tous(5400, 5510), un5400_6299: un(5400, 6290),\n",
    "        tous5400_5519: tous(5400, 5510), un5400_6299: un(5400, 6290),\n"
    "        // (essai E-D) les intervalles des évaluations tenues, et la dernière relevée\n"
    "        tenus: (() => { const iv = []; let a0 = -1, b0 = -1; for (const [t, v] of evals) { if (!v) continue; if (a0 >= 0 && t === b0 + 10) b0 = t; else { if (a0 >= 0) iv.push([a0, b0]); a0 = b0 = t; } } if (a0 >= 0) iv.push([a0, b0]); return iv; })(),\n"
    "        dernier: (() => { let m = -1; for (const t of evals.keys()) if (t > m) m = t; return m; })(),\n")

q = d + '/logique/lieux/detour.json'
if E('F3P') or E('DUREES'):
    j = json.load(open(q))
    if E('F3P'):
        X, Y = map(int, E('F3P').split(','))
        g3 = [g for g in j['gisements'] if g['numero'] == 3][0]
        g3['x'], g3['y'] = X, Y
    if E('DUREES'):
        j['objectif']['duree'] = [int(x) for x in E('DUREES').split(',')]
        sub(d + '/logique/lieux/objectifs.js',
            "function derniereEvaluation(o, k) { if (k < 0) return -1; const b = o.prelevements[k] + o.duree; return b - (b % 10); }",
            "function derniereEvaluation(o, k) { if (k < 0) return -1; const b = o.prelevements[k] + (Array.isArray(o.duree) ? o.duree[k] : o.duree); return b - (b % 10); }")
    json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)

if E('FIN_CONTACT'):
    c = d + '/logique/lieux/contact.json'; j = json.load(open(c)); j['fin'] = int(E('FIN_CONTACT'))
    json.dump(j, open(c, 'w'), ensure_ascii=False, indent=2)

if E('PGARDE'):
    sub(d + '/interface/automates/politique-detour.js', "PARADE = Object.freeze({ seuil: 8, garde: 900,", "PARADE = Object.freeze({ seuil: 8, garde: %d," % int(E('PGARDE')))

if E('SANSPARADE'):
    f = d + '/interface/automates/politique-detour.js'
    sub(f, "const garde = memoire.e !== null || coupeRecente(vue) ? 1 : 0;", "const garde = 0;")
    sub(f, "if (g3 >= 0) libres = paradeDetour(", "if (g3 >= 0 && false) libres = paradeDetour(")

print('patchs :', ' '.join(k + '=' + E(k) for k in ['F3P', 'DUREES', 'FIN_CONTACT', 'PGARDE', 'SANSPARADE'] if E(k)) or 'aucun')

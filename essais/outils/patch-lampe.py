# Patchs d'essai (copie jetable, décision 89 en préparation) sur le code de la décision 88. Variables d'environnement :
#   ABRI=0 : pas de paillasse ; ABRI=x,y,r : paillasse déplacée.
#   AVANCE=chute|annonce|lampe : défaut de l'option avance du Scripté ; 'chute' : l'étape 4 au tic d'effet de la première
#     lampe (sans lampe, 4 200).
#   FU=n : fu10 de la lampe (entretien × n/10).  KL=n : absorption10.
#   TENUE=0 : sans l'étape de tenue.
import os, sys, json
d = sys.argv[1]
E = lambda k, v='': os.environ.get(k, v)
def sub(p, a, b):
    s = open(p).read()
    if s.count(a) != 1: raise SystemExit(f'patch introuvable dans {p}: {a[:60]}')
    open(p, 'w').write(s.replace(a, b))
q = d + '/logique/lieux/lampe.json'; j = json.load(open(q)); L = j['observateur']['lampe']
if E('ABRI') == '0': del L['abri']
elif E('ABRI'): x, y, r = map(int, E('ABRI').split(',')); L['abri'] = {'x': x, 'y': y, 'rayon': r}
if E('FU'): L['fu10'] = int(E('FU'))
if E('KL'): L['absorption10'] = int(E('KL'))
json.dump(j, open(q, 'w'), ensure_ascii=False, indent=2)
p = d + '/interface/automates/politique-lampe.js'
sub(p, "AN_GENRE, AN_T_ANNONCE, AN_FIN,", "AN_GENRE, AN_T_ANNONCE, AN_FIN, AN_T_EFFET,")
sub(p, "AVANCES = Object.freeze(['annonce', 'lampe', 0, 5400]);", "AVANCES = Object.freeze(['annonce', 'lampe', 'chute', 0, 5400]);")
sub(p, "export function creerMemoireLampe({ curiosite = 1, avance = 'annonce', parade = true } = {}) {",
       "export function creerMemoireLampe({ curiosite = 1, avance = '%s', parade = true } = {}) {" % E('AVANCE', 'annonce'))
sub(p, "pioche: false, appels: [] };", "pioche: false, appels: [], effet: -1 };")
sub(p, "    if (memoire.finLampe < 0) memoire.finLampe = A[b + AN_FIN];", "    if (memoire.finLampe < 0) { memoire.finLampe = A[b + AN_FIN]; memoire.effet = A[b + AN_T_EFFET]; }")
sub(p, "      : memoire.finLampe >= 0 ? memoire.avance === 'annonce' || suivant >= memoire.finLampe : suivant >= TIC_SANS_LAMPE;",
       "      : memoire.finLampe >= 0 ? memoire.avance === 'annonce' || (memoire.avance === 'chute' ? suivant >= memoire.effet : suivant >= memoire.finLampe) : suivant >= TIC_SANS_LAMPE;")
if E('TENUE') == '0':
    sub(p, "  if (memoire.etape4 && memoire.riche !== null && libres > 0 && distances[", "  if (false && memoire.etape4 && memoire.riche !== null && libres > 0 && distances[")
v = 'tools/verif-lampe.mjs'
sub(v, "  sansParade: { automate: 'scripte', options: { parade: false } },",
       "  sansParade: { automate: 'scripte', options: { parade: false } },\n  annonce: { automate: 'scripte', options: { avance: 'annonce' } },\n  chute: { automate: 'scripte', options: { avance: 'chute' } },")
# LAMPEG=r : la lampe tombe sur les cellules du joueur à distance ≤ r du centre du gisement le plus extrait de la ronde
# (au lieu des deux octants) ; sans extraction sur un gisement, les octants.
if E('LAMPEG'):
    o = d + '/logique/observateur.js'
    sub(o, """    const lampe = monde.lampe, liste = org.liste, fu = O.fu10, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR; let n = 0;
    for (let k = 0; k < org.n; k++) {""", """    const lampe = monde.lampe, liste = org.liste, fu = O.fu10, ax = O.abriX, ay = O.abriY, r2 = O.abriR * O.abriR; let n = 0;
    const Gx = A.gisements; let gb = -1, vb = 0; for (let g = 1; g < Gx.length; g++) if (Gx[g] > vb) { vb = Gx[g]; gb = g; }
    let sx = 0, sy = 0, sn = 0; if (gb > 0) for (let i = 0; i < monde.N; i++) if (monde.gisement[i] === gb) { sx += i % L; sy += (i / L) | 0; sn++; }
    const RG = RGV, gx = sn > 0 ? sx / sn : -1, gy = sn > 0 ? sy / sn : -1;
    for (let k = 0; k < org.n; k++) {
      if (gx >= 0) { const i = liste[k], ex = i % L - gx, ey = ((i / L) | 0) - gy; if (ex * ex + ey * ey <= RG * RG) { lampe[i] = fu; n++; } continue; }""".replace('RGV', E('LAMPEG')))
# TN=n : l'objectif tenir demande n cellules sur le gisement (au lieu de 8, le seuil de tenu).
if E('TN'):
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.lieuCompte[o.gisement + 1] >= %s;" % E('TN'))
# SCELLE=t : F3 (gisement 3 du lieu, 4 du monde) sous couvercle : absorption nulle sur ses cellules avant le tic t.
if E('SCELLE'):
    sub(d + '/logique/observateur.js', "  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;",
        "  if (monde.gisement[i] === 4 && monde.tic < %s) return 0;\n  return monde.lampe[i] === 0 ? 1 : monde.etatJ2.observateur.absorption10 / 10;" % E('SCELLE'))
# OBJ2=1 : l'objectif tenir demande F3 et F6 tenus ensemble (gisements 4 et 7 du monde).
if E('OBJ2') == '1':
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.lieuTenu[7] !== 0;")
# CUR=n : Curiosité par défaut du Scripté.
if E('CUR'):
    sub(p, "export function creerMemoireLampe({ curiosite = 1,", "export function creerMemoireLampe({ curiosite = %s," % E('CUR'))
# F6P=x,y : F6 déplacé (place de base de l'outil, sans les distances de la décision 25).
if E('F6P'):
    X, Y = E('F6P').split(',')
    sub(v, "place: Object.freeze([10, 43]), dureeLampe: 720 });", "place: Object.freeze([%s, %s]), dureeLampe: 720 });" % (X, Y))
    sub(v, " || !placeValide(place).tient) {", ") {")
    sub(v, "val('--place', '10,43')", "val('--place', '%s,%s')" % (X, Y))
# OBJ3=1 : l'objectif tenir F3 ne se gagne que si F6 a été tenu au moins une fois avant (gisement 7 du monde).
if E('OBJ3') == '1':
    sub(d + '/logique/lieux/objectifs.js', "    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0;",
        "    if (monde.travail.lieuTenu[7] !== 0) monde.travail.f6vu = 1;\n    const tenu = monde.travail.lieuTenu[o.gisement + 1] !== 0 && monde.travail.f6vu === 1;")

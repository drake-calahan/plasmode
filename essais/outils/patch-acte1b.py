# Patchs d'essai de la seconde partie de la passe de conception de l'acte I (cahier du J3, § 0.8, décision 2 ; branche
# essais/acte1-b, jamais fusionnée), sur le code de b63cc08. Appliqué à la copie de la tâche, jamais commis dans src/.
# Variables d'environnement (aucune : rien ne change) :
#   ESSAI_JETONS_DEPART=n   n jetons de départ au joueur dans les lieux 2 à 4 (repli Trésor du J2, pas 1 ; essai E4 de la
#                           nuit 2, branche essais/batteries-j2, même code).
#   ESSAI_PLAFOND_ACTE_I=s  plafond du trésor de sucre de l'acte I dans les lieux 2 à 4 (pas 2 ; essai E5) : 15, 60 ou 120.
#   RENDRE=1                l'expert, objectif relie (Le détour) : un `rendre` dont la branche aval porte les cellules les
#                           plus proches du gisement de l'objectif perd 0,25 × (1 − d_avec / d_sans) d'avancement, d étant
#                           la distance (chanfrein) des cellules de o au centre du gisement, avec et sans la branche (ΔA
#                           négatif ; la régression de l'expert au Détour avec rendre, décision 92 b du J2).
# Les patchs de La lampe (F6P, EXPL, OBJF6, SF6, SF6T, SUCC…) restent ceux d'essais/outils/patch-lampe3.py.
import os, sys
d = sys.argv[1]
E = lambda k, v='': os.environ.get(k, v)
def sub(p, a, b):
    s = open(p).read()
    if s.count(a) != 1: raise SystemExit(f'patch introuvable dans {p} ({s.count(a)} fois) : {a[:70]}')
    open(p, 'w').write(s.replace(a, b))

p = d + '/jeu/partie.js'
if E('ESSAI_JETONS_DEPART') or E('ESSAI_PLAFOND_ACTE_I'):
    nj, pl = int(E('ESSAI_JETONS_DEPART', '0')), int(E('ESSAI_PLAFOND_ACTE_I', '0'))
    sub(p, "import { chargerLieu } from '../logique/lieux/charger.js';",
           "import { chargerLieu } from '../logique/lieux/charger.js';\nimport { nouveauJeton } from '../logique/intention.js';")
    sub(p, "    verifierGraine(g);\n    const monde = chargerLieu(source, { graine: g, bruitLongueur: bruitLongueur ?? 0.15 });\n    return { monde, nom: source.nom, graine: g, joueur: null };",
           "    verifierGraine(g);\n"
           "    // (essai ESSAI_JETONS_DEPART / ESSAI_PLAFOND_ACTE_I, lieux 2 à 4)\n"
           "    const lieu24 = ['detour', 'contact', 'lampe'].includes(source.nom);\n"
           "    if (lieu24 && %d > 0) source = { ...source, plafondActeI: %d };\n"
           "    const monde = chargerLieu(source, { graine: g, bruitLongueur: bruitLongueur ?? 0.15 });\n"
           "    if (lieu24 && %d > 0) { const J = monde.organismes[1].etat.jetons; while (J.length < %d) J.push(nouveauJeton()); }\n"
           "    return { monde, nom: source.nom, graine: g, joueur: null };" % (pl, pl, nj, nj))

o = d + '/logique/lieux/objectifs.js'
if E('RENDRE') == '1':
    sub(o, "function estimerRelie(monde, L, ob, o, c, H) {\n  const g = ob.gisement + 1, tic = monde.tic, th = tic + 60 * H;\n",
           "function estimerRelie(monde, L, ob, o, c, H) {\n"
           "  // (essai RENDRE) la branche aval d'un rendre porte-t-elle les cellules les plus proches du gisement ?\n"
           "  let penRendre = 0;\n"
           "  if (c && c.type === 'rendre') {\n"
           "    const nb = marquerBranche(monde, o, c.structure);\n"
           "    if (nb > 0) {\n"
           "      const Gr = monde.etat.gisements[ob.gisement + 1], ic = Gr.y * monde.L + Gr.x;\n"
           "      const dAvec = distanceA(monde, o, ic, 1, false), dSans = distanceA(monde, o, ic, 1, true);\n"
           "      effacerBranche(monde, nb);\n"
           "      if (dAvec < LOIN && dSans > dAvec) penRendre = 0.25 * (1 - dAvec / (dSans < LOIN ? dSans : LOIN));\n"
           "    }\n"
           "  }\n"
           "  return estimerRelie0(monde, L, ob, o, c, H) - penRendre;\n"
           "}\n"
           "function estimerRelie0(monde, L, ob, o, c, H) {\n  const g = ob.gisement + 1, tic = monde.tic, th = tic + 60 * H;\n")
print('patchs :', ' '.join(k + '=' + E(k) for k in ['ESSAI_JETONS_DEPART', 'ESSAI_PLAFOND_ACTE_I', 'RENDRE'] if E(k)) or 'aucun')

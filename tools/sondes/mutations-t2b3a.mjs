// PLASMODE v2 — les mutations du lot T2b-3a (décision 194 a, b et c du cahier du J3, § 0.76 ; docs/v2/s1/lot-t2b-3a.md), sur le modèle de mutations-s2i.mjs.
// A : le champ 55, les comptes du gain ; B : où en est le corps ; C : la ligne du Trésor ; D : la cause la plus lourde ; E : ce qui arrive à un flocon, et son nom ; F : qui, et où ;
// G : combien de temps, et la hausse qu'un Appel a causée ; H : la feuille ; R : ce que la décision 198 (b, d, e) en ôte, et (c) y ajoute (R15 à R20) ; T : la décision 199 (a), la ligne au pouls où le chiffre tombe, et la faim du cœur ; I : le panneau et le portrait ; P : les phrases, une à une. Les règles que l'écran avait déjà (seuil de 3 S,
// nom de départ, veines et cellules, le carnet qui se tait) sont à mutations-s2e.mjs : G1 à G12, V4, E9, E10 et E22. Relevé : docs/v2/s1/releves/t2b3a-mutations.jsonl.
//
// Usage : node tools/sondes/mutations-t2b3a.mjs <copie> [--json] [--seules=A1,D2,…]
//         node tools/sondes/mutations-t2b3a.mjs <dépôt> --verifier [--json]
//   <copie> : une copie jetable du dépôt ; le dépôt de la sonde lui-même est refusé (code 2). Code 1 si un motif manque ou se répète, ou si une mutation
//   survit.
import { readFileSync, writeFileSync, realpathSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { jugerEssais, verdictMutation, compileApres, avecCompilation } from './juger-mutation.mjs';

const CO = 'src/logique/comptes.js', CP = 'src/logique/corps.js', OB = 'src/logique/observateur.js', GA = 'src/interface/gain.js', TG = 'src/interface/textes/gain.js', HU = 'src/interface/hud.js', EV = 'src/interface/textes/eveil.js', RE = 'src/interface/ressenti.js', CA = 'src/interface/carnet.js', LE = 'src/interface/lentilles.js';
// (les pouls fabriqués d'abord ; les trois parties jugées par le monde, au premier essai de gain-194, prennent une minute)
const comptes = ['tests/comptes-194.test.mjs'], dits = ['--test-name-pattern=194 \\((a|b|c|b, c|a, b, c|b, 3)\\)', 'tests/gain-194.test.mjs'], reunion = ['tests/gain-198.test.mjs'], ligne199 = ['--test-name-pattern=199 \\(a, [1-4]\\)', 'tests/gain-199.test.mjs'];
const MUTATIONS = [
  // (lot T3-1, décision 230 : motifs refaits, la mutation reste la même ; T25 : la feuille dit aussi que le cœur attend)
  // [id, nom, fichier, motif, remplacement, essais]
  // A : le champ 55 est le livre du monde (194 b)
  ['A1', 'ce que ta coupe laisse au sol passe pour une coupe d\'elle', CO, 'COLONNE[CAUSES_RUPTURE.coupe] = CG_COUPE;', 'COLONNE[CAUSES_RUPTURE.coupe] = CG_COUPE_ELLE;', comptes],
  ['A2', 'sa coupe passe pour la tienne', CO, 'COLONNE[CAUSES_RUPTURE.coupeEtrangere] = CG_COUPE_ELLE;', 'COLONNE[CAUSES_RUPTURE.coupeEtrangere] = CG_COUPE;', comptes],
  ['A3', 'le phosphore compte comme du sucre', CO, 'garde = k === 0 ? 1 : 0;', 'garde = 1;', comptes],
  ['A4', 'un flocon garde ce qu\'il a donné au transport d\'avant', CO, ' X[g] = 0; }', ' }', comptes],
  ['A5', 'chaque flocon écrit à la place du suivant', CO, 'g <= CG_NB_FLOCONS ? g - 1 : CG_NB_FLOCONS - 1', 'g < CG_NB_FLOCONS ? g : CG_NB_FLOCONS - 1', comptes],
  ['A6', 'le cédé depuis le début de la partie', CO, 'C[CG_CEDE] = cede - c0;', 'C[CG_CEDE] = cede;', comptes],
  ['A7', 'le pris depuis le début de la partie', CO, 'C[CG_PRIS] = recu - r0;', 'C[CG_PRIS] = recu;', comptes],
  ['A8', 'le champ change à chaque tic', 'src/logique/bilan.js', 'clorePouls(org, tic % per === per - 1 ? 1 : 0);', 'clorePouls(org, 1);', comptes],
  ['A9', 'la trame porte le pouls en cours', CO, 'C[CG_LARGEUR + c] : 0;', 'C[c] : 0;', comptes],
  ['A10', 'ce qui tombe au sol ne se compte pas', CP, 'comptes[col] += u * reste; ', '', comptes],
  ['A11', 'une cellule coupée qui meurt ne se compte pas', CP, ' comptes[CG_DELIE] += (delie ? u : 0) * (1 - rr) * brule;', '', comptes],
  ['A12', 'une cellule rendue qui meurt ne se compte pas', CP, ' comptes[CG_RENDUE] += u * rr * brule;', '', comptes],
  ['A13', 'ce qu\'une branche rendue brûle ne se compte pas', 'src/logique/rendre.js', 'perdu += k === 0 ? br : 0;', '', comptes],
  ['A14', 'un morceau coupé qui maigrit ne se compte pas', 'src/logique/tissu.js', ' org.etatJ2.comptes[CG_DELIE] += perdu[0] - avant;', '', comptes],
  ['A15', 'ce que le scalpel emporte ne se compte pas', OB, '      if (k === 0) org.etatJ2.comptes[CG_SCALPEL] += q;', '     ', comptes],
  ['A16', 'la lampe compte comme le scalpel', OB, 'if (q === 0) org.etatJ2.comptes[CG_LAMPE] += v;', 'if (q === 0) org.etatJ2.comptes[CG_SCALPEL] += v;', comptes],
  ['A17', 'un pas ordonné du cœur ne se compte pas', 'src/logique/coeur.js', ' org.etatJ2.comptes[CG_COEUR] += PRIX_PAS_COEUR;', '', comptes],
  ['A18', 'le mobile versé au sol ne se compte pas', CP, '    if (k === 0) org.etatJ2.comptes[colonneSol(monde)] += q;', '   ', comptes],
  ['A19', 'les comptes dans l\'empreinte', 'src/logique/monde.js', " && k !== 'comptes'", '', comptes],
  ['A20', 'une vieille sauvegarde compte tout le contact d\'avant', CP, 'if (sansComptes) reprendreComptes(org);', '', comptes],
  ['A21', 'aucun flocon ne compte', 'src/logique/transport.js', ' xP[gis[i]] += xa;', '', comptes],
  ['A22', 'le prix d\'une carte passe pour de la maigreur', 'src/logique/evolution/expression.js', ' if (k === 0) J.comptes[CG_GENE] += q;', '', comptes],
  ['A23', 'le Trésor gonflé passe pour de la maigreur', 'src/logique/coeur.js', 'org.etat.cumul.pertes[k] += q; if (k === 0) org.etatJ2.comptes[CG_AUTRE] += q; }', 'org.etat.cumul.pertes[k] += q; }', comptes],
  ['A24', 'le cœur du Quorum passe pour de la maigreur', 'src/logique/coeur.js', ' if (k === 0) org.etatJ2.comptes[CG_AUTRE] += t; }', ' }', comptes],
  ['A25', 'le second prix de l\'Éclaireuse passe pour de la maigreur', 'src/logique/croissance.js', ' if (k === 0) org.etatJ2.comptes[CG_AUTRE] += surplus;', '', comptes],
  ['A26', 'le phosphore d\'une carte compte aussi', 'src/logique/croissance.js', ' if (k === 0) org.etatJ2.comptes[CG_AUTRE] += surplus;', ' org.etatJ2.comptes[CG_AUTRE] += surplus;', comptes],
  ['A27', 'le phosphore du cœur du Quorum compte aussi', 'src/logique/coeur.js', ' if (k === 0) org.etatJ2.comptes[CG_AUTRE] += t; }', ' org.etatJ2.comptes[CG_AUTRE] += t; }', comptes],
  ['A28', 'le phosphore du Trésor gonflé compte aussi', 'src/logique/coeur.js', 'org.etat.cumul.pertes[k] += q; if (k === 0) org.etatJ2.comptes[CG_AUTRE] += q; }', 'org.etat.cumul.pertes[k] += q; org.etatJ2.comptes[CG_AUTRE] += q; }', comptes],
  // B : où en est le corps (194 a)
  ['B1', 'un gain positif dit toujours que le corps grandit', GA, 'a.net > NEUTRE) return n > 0 ?', 'a.net > NEUTRE) return true ?', dits],
  ['B2', 'le corps garde du sucre même quand son tissu en prend plus', GA, 'sucre > NEUTRE && sucre > m ?', 'sucre > NEUTRE ?', dits],
  ['B3', 'il n\'épaissit jamais', GA, ' : m > 0 ? etatGain(E.epaissit) :', ' :', dits],
  ['B4', 'il tient quand ses Trésors prennent plus que le gain', GA, 'm < -NEUTRE || (n < 0 && m < 0) ? etatGain(E.maigrit, Math.min(0, n)) :', '', dits],
  ['B5', 'le Trésor du second cœur passe pour du sucre gardé', GA, 'a.net - m - (a.tresors - b.tresors)', 'a.net - m - (a.tresor - b.tresor)', dits],
  ['B6', 'il ne puise jamais dans son sucre', GA, 'sucre < -NEUTRE && sucre < m ? etatGain(E.puise) :', '', dits],
  ['B7', 'au premier pouls, il a grandi de tout son corps', GA, 'if (b.p !== a.p - 1 || !a.bon) return', 'if (!a.bon) return', dits],
  ['B8', 'des comptes faux disent quand même où il en est', GA, 'if (b.p !== a.p - 1 || !a.bon) return', 'if (b.p !== a.p - 1) return', dits],
  ['B9', 'à l\'équilibre, il tient toujours', GA, 'return n > 0 && m > 0 ? etatGain(E.grandit, n) : n < 0 && m < 0 ? etatGain(E.maigrit, n) : etatGain(E.tient);', 'return etatGain(E.tient);', dits],
  ['B10', 'le pouls du scalpel se lit comme un autre', GA, 'E[b + EV_A1] === GENRES_ANNONCE.prelevement)', 'E[b + EV_A1] === 9)', dits],
  ['B11', 'l\'allumage de la lampe passe pour un prélèvement', GA, 'type === EVENEMENTS.intervention && E[b + EV_A1] === GENRES_ANNONCE.prelevement', 'type === EVENEMENTS.intervention', dits],
  ['B12', 'le prix d\'une carte passe pour du sucre gardé', GA, ' || (type === EVENEMENTS.expression && E[b + EV_A1] === JOUEUR)) frappe', ') frappe', dits],
  ['B13', 'la carte d\'une autre souche passe pour la tienne', GA, 'type === EVENEMENTS.expression && E[b + EV_A1] === JOUEUR', 'type === EVENEMENTS.expression', dits],
  ['B14', 'au pouls d\'après, ce qu\'il a pris passe pour du sucre bu', GA, 'if (a.frappe || b.frappe) return', 'if (a.frappe) return', dits],
  ['B15', 'au pouls du scalpel, « tes S gagnés restent dans ton corps »', GA, 'if (suite && !a.frappe && a.s', 'if (suite && a.s', dits],
  ['B16', 'un prélèvement compte pour toujours', GA, 'phi = 0; frappe = false; pousse', 'phi = 0; pousse', dits],
  ['B17', 'au pouls du scalpel, le corps ne fait que grandir ou maigrir', GA, 'etatGain(E.grandit, n) : etatGain(E.epaissit)) : etatGain(m < -NEUTRE ? E.maigrit : E.tient)', 'etatGain(E.grandit, n) : etatGain(E.tient)) : etatGain(E.maigrit)', dits],
  ['B18', 'il tient avec des cellules de moins', GA, 'm < -NEUTRE || (n < 0 && m < 0) ?', 'm < -NEUTRE ?', dits],
  // C : la ligne du Trésor (194 a)
  ['C1', 'il faut 2 S pour qu\'il monte', GA, 'TRESOR_BOUGE = 0.25', 'TRESOR_BOUGE = 2', dits],
  ['C2', 'il baisse quand il monte', GA, 'd >= TRESOR_BOUGE ? SENS_TRESOR.monte : d <= -TRESOR_BOUGE ? SENS_TRESOR.baisse', 'd >= TRESOR_BOUGE ? SENS_TRESOR.baisse : d <= -TRESOR_BOUGE ? SENS_TRESOR.monte', dits],
  ['C3', 'le gain négatif passe pour un gain', GA, 'gagne = a => a.bon && a.s >= 1 && a.net > NEUTRE;', 'gagne = a => a.bon;', dits],   // (refait à T2b-12, 228 e : la même condition, écrite une fois)
  ['C4', '« rien n\'y arrive » quand le cœur a de quoi', GA, ' && a.phi <= CONCENTRATION_PUITS', '', dits],
  ['C5', 'la concentration du cœur lue à la fin du pouls seulement', GA, 'phi = Math.max(phi, vue.phi', 'phi = Math.max(0, vue.phi', dits],
  ['C6', 'plein, il reste', GA, 'if (lu.plein || lu.plafond <= 0) return 0;', '', dits],   // (refait à T2b-12, 228 e)
  ['C7', 'entre deux pouls, la ligne ne suit pas le Trésor', GA, '    modele.tresor = tresor(vue);\n    if (dit !== null && dementie', '    if (dit !== null && dementie', dits],   // (refait à T2b-12)
  ['C8', 'le panneau n\'en dit rien', HU, 'e.enVol | 0, gain !== null ? gain.tresor : 0);', 'e.enVol | 0, 0);', dits],
  // D : la cause la plus lourde (194 b)
  ['D1', 'la chute se compte sur un pouls', GA, 'd2 = e.p === a.p - 2 && a.bon && e.bon ? e.s - a.s : 0', 'd2 = 0', dits],
  ['D2', 'un pouls dont les comptes ne tombent pas juste nomme une cause', GA, 'b.p === a.p - 1 && a.bon && b.bon ?', 'b.p === a.p - 1 ?', dits],
  ['D3', 'le bilan peut perdre 9 S sans que les comptes le voient', GA, ' && Math.abs(a.net - a.s) <= ECART_BILAN', '', dits],
  ['D4', 'les flocons peuvent ne pas faire le revenu', GA, 'Math.abs(flocons - L[0]) <= ECART_FLOCONS && ', '', dits],
  ['D5', 'ce que tes cellules cèdent au contact ne compte pas dans l\'usure', GA, '= -a.combat - a.cede;', '= -a.combat;', dits],
  ['D6', 'la maigreur reprend le fragment, la branche, le scalpel et le cœur', GA, 'L[4] + L[5] - C[CG_DELIE] - C[CG_RENDUE] - C[CG_SCALPEL] - C[CG_COEUR]', 'L[4] + L[5]', dits],
  ['D7', 'la pompe du cœur n\'est dans aucune cause', GA, '= -(L[2] - a.combat) - L[3];', '= -(L[2] - a.combat);', dits],
  ['D8', 'ta coupe passe pour la sienne', GA, 'x[F + FA.coupeElle] = -C[CG_COUPE_ELLE]; x[F + FA.coupe] = -C[CG_COUPE];', 'x[F + FA.coupeElle] = -C[CG_COUPE]; x[F + FA.coupe] = -C[CG_COUPE_ELLE];', dits],
  ['D9', 'une branche rétractée passe pour un fragment coupé', GA, 'x[F + FA.delie] = -C[CG_DELIE]; x[F + FA.rendue] = -C[CG_RENDUE];', 'x[F + FA.delie] = -C[CG_RENDUE]; x[F + FA.rendue] = -C[CG_DELIE];', dits],
  ['D10', 'le scalpel passe pour un pas du cœur', GA, 'x[F + FA.scalpel] = -C[CG_SCALPEL]; x[F + FA.coeur] = -C[CG_COEUR];', 'x[F + FA.scalpel] = -C[CG_COEUR]; x[F + FA.coeur] = -C[CG_SCALPEL];', dits],
  ['D11', 'les restes au sol ne comptent pas', GA, 'x[F + FA.sol] = L[1];', '', dits],
  ['D12', 'ce que tu prends au contact ne compte pas', GA, 'x[F + FA.pris] = C[CG_PRIS];', '', dits],
  ['D13', 'les cellules isolées ne comptent pas', GA, 'x[F + FA.isolee] = -C[CG_ISOLEE];', '', dits],
  ['D14', 'le trop-plein d\'un second cœur ne compte pas', GA, 'x[F + FA.trop] = -L[6];', '', dits],
  ['D15', 'la lampe passe pour le scalpel', GA, 'x[F + FA.lampe] = -C[CG_LAMPE];', 'x[F + FA.scalpel] -= C[CG_LAMPE];', dits],
  ['D16', 'ce que l\'écran ne sait pas nommer passe pour la cause suivante', GA, "if (famille === FA.autre) return null;", "if (famille === FA.autre) return causeDe(vue, { ...a, part: a.part.with(f, 0) }, { ...b, part: b.part.with(f, 0) }, plusLourde({ ...a, part: a.part.with(f, 0) }, { ...b, part: b.part.with(f, 0) }, 1));", dits],
  ['D17', 'le sel passe pour de la maigreur', GA, ' - vue.autodigestion[0]);', ');', dits],
  ['D18', 'le Trésor d\'un cœur mort passe pour une usure', GA, 'a.usure = a.cede / 2;', 'a.usure = Math.max(0, L[7] - C[CG_COUPE] - C[CG_COUPE_ELLE] - C[CG_ISOLEE]);', dits],
  ['D19', 'une carte exprimée passe pour de la maigreur', GA, ' - C[CG_GENE]', '', dits],
  ['D20', 'ce que brûle une carte passe pour de la maigreur', GA, ' - C[CG_AUTRE]', '', dits],
  // E : ce qui arrive à un flocon, et son nom (194 b)
  ['E1', 'vide seulement au dernier grain', GA, 'VIDE_ECRIT = 0.5', 'VIDE_ECRIT = 0.05', dits],
  ['E2', 'un flocon coupé de toi passe pour perdu', GA, 'a.coupees[g] > 0 ? ETATS_FLOCON.coupe : ', '', dits],
  ['E3', 'des cellules coupées du cœur y mangent encore', GA, 'if (relie[i] === 1) {', 'if (relie[i] < 9) {', dits],
  ['E4', 'il ne se vide jamais', GA, 'if (a.nourries[g] < b.nourries[g] && a.miennes[g] >= b.miennes[g]) return ETATS_FLOCON.epuise;', '', dits],
  ['E5', 'moins tenu, il se vide', GA, 'a.nourries[g] < b.nourries[g] && a.miennes[g] >= b.miennes[g]', 'a.nourries[g] < b.nourries[g]', dits],
  ['E6', 'moins de cellules dessus ne se dit pas', GA, 'return a.miennes[g] < b.miennes[g] ? ETATS_FLOCON.moins : ', 'return ', dits],
  ['E7', 'une rivale déjà là compte comme si elle arrivait', GA, 'a.rivales[g] > b.rivales[g]', 'a.rivales[g] > 0', dits],
  ['E8', 'deux flocons riches sont chacun « le flocon riche »', GA, 'if (b.riche && !L.some(q => q !== b && q.numero !== dessous && q.riche))', 'if (b.riche)', dits],
  ['E9', 'le flocon du cœur se nomme par un côté', GA, ' if (dessous === numero) return NOMS_FLOCON.sous;', '', dits],
  ['E10', 'deux flocons du même côté ont le même nom', GA, 'return seul(croix) ? croix(b) :', 'return true ? croix(b) :', dits],
  ['E11', 'repris en route, un flocon est « de départ »', GA, 'if (lieu === null && vus++ === 0 && t < POULS)', 'if (lieu === null && vus++ === 0)', dits],
  ['E12', 'un flocon prend la direction d\'un autre', GA, ': montre(k) ? k :', ': true ? k :', dits],
  ['E13', 'un flocon riche sans direction à lui n\'est plus riche', GA, ': b.riche ? NOMS_FLOCON.unRiche : NOMS_FLOCON.un;', ': NOMS_FLOCON.un;', dits],
  ['E14', 'un flocon que l\'écran ne connaît pas est « sous ton cœur »', GA, 'if (b === undefined) return NOMS_FLOCON.un;', 'if (b === undefined) return NOMS_FLOCON.sous;', dits],
  // F : qui, et où (194 b)
  ['F1', 'parmi deux rivales, la dernière est accusée', GA, 'return n === 1 ? soucheDe(vue, qui) : 0;', 'return n > 0 ? soucheDe(vue, qui) : 0;', dits],
  ['F2', 'tout ce qui use est un reste', GA, 'c.reste = griffes > 0;', 'c.reste = true;', dits],
  ['F3', 'une usure partout a un côté', GA, '>= 3 * total ? mieux : -1;', '> 0 ? mieux : -1;', dits],
  ['F4', 'un contact qui n\'use pas donne le côté', GA, 'if (K[i] !== CONTACT_SANS_PERTE) usees', 'usees', dits],
  ['F5', 'la coupe ne dit pas laquelle des deux', GA, 'c.souche = rivaleSeule(vue, coupeur) || rivaleSeule(vue, presentes(vue)); c.lieu', 'c.souche = rivaleSeule(vue, presentes(vue)); c.lieu', dits],
  ['F6', 'ta coupe prend le lieu de la sienne', GA, 'coupe = c; else if (E[b + EV_A3] === CAUSES_RUPTURE.coupeEtrangere) coupeElle = c;', 'coupeElle = c; else if (E[b + EV_A3] === CAUSES_RUPTURE.coupeEtrangere) coupe = c;', dits],
  ['F7', 'la maigreur est où est le corps, pas où il fond', GA, 'if (masses[i] > m && (m > 0 ? relie[i] === 1 : masses[i] < MOURANTE)) fonte', 'if (m > 0) fonte', dits],
  ['F8', 'ce que tu prends n\'a de nom qu\'au contact', GA, 'c.souche = rivaleSeule(vue, orgs) || rivaleSeule(vue, presentes(vue));', 'c.souche = rivaleSeule(vue, orgs);', dits],
  ['F9', 'le scalpel est où il frappera la prochaine fois', GA, ' && A[b + AN_T_EFFET] <= vue.tic && (m', ' && (m', dits],
  ['F10', 'toute annonce montre où', GA, 'A[b + AN_GENRE] === genre && ', '', dits],
  ['F11', 'le scalpel est où il a frappé la première fois', GA, 'A[b + AN_T_EFFET] > A[m + AN_T_EFFET]', 'A[b + AN_T_EFFET] < A[m + AN_T_EFFET]', dits],
  ['F12', 'la lampe est où est le scalpel', GA, 'famille === FA.lampe ? GENRES_ANNONCE.lampe : GENRES_ANNONCE.prelevement', 'GENRES_ANNONCE.prelevement', dits],
  ['F13', 'une coupe passe pour de la maigreur, du côté où elle tombe', GA, ' : masses[i] < MOURANTE)) fonte', ' : true)) fonte', dits],
  ['F14', 'une cellule morte de faim n\'était nulle part', GA, ' : masses[i] < MOURANTE)) fonte', ' : false)) fonte', dits],
  ['F15', 'un fragment coupé donne son côté à la maigreur', GA, '(m > 0 ? relie[i] === 1 : ', '(m > 0 ? true : ', dits],
  ['F16', 'la maigreur ne se lit qu\'à la fin du pouls', GA, ' else if (t % RELEVE === RELEVE - 1) fondre(vue, corpsMarque(vue));', '', dits],
  ['F17', 'le côté d\'un pouls reste au suivant', GA, 'frappe = false; pousse = false; fonte.fill(0);\n      } else', 'frappe = false; pousse = false;\n      } else', dits],
  ['F18', 'un côté se dit dès les deux tiers', GA, '4 * (S[mieux] + S[(mieux + 1) % 8] + S[(mieux + 7) % 8]) >= 3 * total', '3 * (S[mieux] + S[(mieux + 1) % 8] + S[(mieux + 7) % 8]) >= 2 * total', dits],
  ['F19', 'une perte de 1 S a un côté', GA, 'LIEU_MIN = 1.5', 'LIEU_MIN = 0.5', dits],
  ['F20', 'l\'usure d\'un pouls reste au suivant', GA, '        usees.fill(0); griffes = 0;', '        griffes = 0;', dits],
  ['F21', 'une perte de 2 S n\'a pas de côté', GA, 'LIEU_MIN = 1.5', 'LIEU_MIN = 2.5', dits],
  // G : combien de temps, et la hausse (194 b)
  ['G1', 'une autre cause prend la place avant deux pouls', GA, 'meme(c, dit.cause) || age >= TENUE ||', 'true ||', ligne199],
  ['G2', 'une cause s\'efface au pouls d\'après', GA, 'a.p - dit.cause.p >= TENUE && (', '(', dits],
  ['G3', 'une hausse que tu n\'as pas ordonnée se dit', GA, 'f >= 0 && f < F && ordonnes.has(f)', 'f >= 0 && f < F', dits],
  ['G4', 'chaque gorgée de plus se dit', GA, 'if (dit.cause.hausse) ordonnes.delete(dit.cause.flocon); ', '', dits],
  ['G5', 'une Morsure compte comme un Appel', GA, " || T[b + EP_TYPE] === TYPE_MORSURE || epingles", ' || epingles', dits],
  ['G6', 'un flocon où ton corps était déjà', GA, ' && !surFlocon(vue, g)) ordonnes', ') ordonnes', dits],
  ['G7', 'une chute attend que la hausse soit lue', GA, 'if (dit !== null && dit.cause.hausse && b.s > a.s) finir();', '', ligne199],
  ['G8', 'une hausse reste comme une chute', GA, '(dit.cause.hausse || a.s > dit.s ||', '(a.s > dit.s ||', dits],
  ['G9', 'une cause qui s\'alourdit repart pour deux pouls', GA, 'if (dit !== null && meme(c, dit.cause)) c.p = Math.min(c.p, dit.cause.p); ', '', dits],
  // H : la feuille (194 a et c)
  ['H1', 'elle ne s\'ouvre pas sur la cause', GA, "    if (modele.cause !== null) vu.push(...phraseCause(modele.cause, vue.jetons[JE_LIBRES], nombreEpingles(vue)).filter(t => t !== ''));\n", '', dits],
  ['H2', 'elle tait où en est le corps', GA, "    if (etat !== AUCUN && dansLeSens(modele.cause, etat.e)) vu.push(`${etat.texte}.`);\n", '', reunion],
  ['H3', 'un Trésor qui baisse : « tes S restent dans ton corps »', GA, ' && dT > -TRESOR_BOUGE) vu', ') vu', dits],
  ['H4', 'elle tait pourquoi le Trésor ne se remplit pas', GA, '    if (modele.tresor >= SENS_TRESOR.reste && gagne(a) && a.phi <= CONCENTRATION_PUITS) vu.push(TRESOR_SEC);\n', '', dits],   // (refait à T2b-12, 228 e)
  ['H5', 'les Pertes sans ordre', GA, '.sort((p, q) => q[1] - p[1])', '', dits],
  ['H6', 'des lignes à 0 S', GA, 'l.filter(q => q[1] >= 1)', 'l.slice()', dits],
  ['H7', 'une coupe sans son côté', GA, '-x[F + FA.coupeElle], lieuPoint(vue, coupeElle)]', '-x[F + FA.coupeElle], -1]', dits],
  ['H8', 'l\'usure comptée aussi aux Échanges', GA, 'rnd(a.cede - a.usure)', 'rnd(a.cede)', dits],
  ['H9', 'le sel de l\'autodigestion n\'y est plus', GA, ', ...(sel !== 0 ? [ligneAutodigestion(sel)] : []),', ',', dits],
  ['H10', 'la ligne « écart · arrondi » y revient', GA, '[avec.cede, rnd(a.cede - a.usure)]])),\n', "[avec.cede, rnd(a.cede - a.usure)]])), 'écart 0,0 S · arrondi 0,0 S',\n", reunion],   // (décision 198 b ; forme d'avant : « l'arrondi passe pour l'écart »)
  ['H11', 'la feuille ouverte reste au pouls d\'avant', HU, 'sig[7 + LI_LARGEUR] = gain === null ? -1 : gain.version;', 'sig[7 + LI_LARGEUR] = -1;', dits],
  ['H12', 'elle rouvre l\'ancienne addition', HU, "      if (g !== null && g.feuille !== null) return forme({ ...g.feuille, decision: null });\n", '', dits],
  ['H13', 'avec les boutons du J2, elle rouvre l\'ancienne addition', HU, 'const base = feuilleDe(vue, feuille, { gain });', 'const base = feuilleDe(vue, feuille);', dits],
  ['H14', 'une perte sans nom se tait', GA, ', [NOMS_PERTES.autre, -x[F + FA.autre], -1]', '', dits],
  ['H15', 'la lampe sans son côté', GA, '-x[F + FA.lampe], lieuFrappe(vue, GENRES_ANNONCE.lampe)]', '-x[F + FA.lampe], -1]', dits],
  ['H16', 'le scalpel sans son côté', GA, '-x[F + FA.scalpel], lieuFrappe(vue, GENRES_ANNONCE.prelevement)]', '-x[F + FA.scalpel], -1]', dits],
  // R : ce que la décision 198 ôte de la feuille (b, d), et le seuil écrit une seule fois (e)
  ['R1', 'elle dit l\'état du corps sous toute cause', GA, 'etat !== AUCUN && dansLeSens(modele.cause, etat.e)', 'etat !== AUCUN', reunion],
  ['R2', 'elle ne le dit jamais sous une cause', GA, 'c === null || (c.hausse', 'c === null || c === undefined && (c.hausse', reunion],
  ['R3', 'elle ne le dit que sous une cause', GA, 'c === null || (c.hausse', 'c !== null && (c.hausse', reunion],
  ['R4', 'sous une chute, « Ton corps tient »', GA, ': e > ETATS_GAIN.tient);', ': e >= ETATS_GAIN.tient);', reunion],
  ['R5', 'sous une chute, il puise dans son sucre et elle le tait', GA, ': e > ETATS_GAIN.tient);', ': e === ETATS_GAIN.maigrit);', reunion],
  ['R6', 'une hausse jugée comme une chute', GA, 'c.hausse ? e < ETATS_GAIN.tient :', 'c.hausse ? e > ETATS_GAIN.tient :', reunion],
  ['R7', 'un corps qui a grandi jugé comme une chute', GA, 'c.famille === FA.entretien ? e === ETATS_GAIN.grandit || e === ETATS_GAIN.epaissit :', '', reunion],
  ['R8', 'sous « Tes veines ont épaissi », il garde du sucre', GA, 'e === ETATS_GAIN.grandit || e === ETATS_GAIN.epaissit', 'e < ETATS_GAIN.tient', reunion],
  ['R9', 'sous « Tes veines ont épaissi », il épaissit et elle le tait', GA, 'e === ETATS_GAIN.grandit || e === ETATS_GAIN.epaissit', 'e === ETATS_GAIN.grandit', reunion],
  ['R10', 'avant le premier pouls, la ligne d\'outil y revient', 'src/interface/textes/eveil.js', '    pourquoi: [],\n    decision: null,\n', "    pourquoi: ['écart 0,0 S', 'arrondi 0,0 S'],\n    decision: null,\n", reunion],
  ['R11', 'un « Pourquoi » sans ligne s\'écrit', HU, "(f.u1 !== true && f.genre !== 'bilan') || f.pourquoi.length > 0", 'f.u1 !== true || f.pourquoi.length > 0', reunion],
  ['R12', 'le seuil d\'une chute s\'écrit à part', GA, 'd >= SEUIL_DIT ||', 'd >= 3 ||', reunion],
  ['R13', 'le seuil d\'une Morsure s\'écrit à part', 'src/interface/textes/fins.js', 'if (compte.forte >= SEUIL_DIT)', 'if (compte.forte >= 3)', reunion],
  ['R14', 'à quatre S seulement', TG, 'SEUIL_DIT = 3', 'SEUIL_DIT = 4', reunion],
  ['R15', 'elle se dit alors que ton Trésor ne baisse pas', GA, ' && dT <= -TRESOR_BOUGE) vu.push(TRESOR_POUSSEE)', ') vu.push(TRESOR_POUSSEE)', reunion],
  ['R16', 'elle se dit sans Poussée', GA, 'if (suite && pousse && dT', 'if (suite && dT', reunion],
  ['R17', 'finie avant la fin du pouls, elle est oubliée', GA, 'pousse = true; paye = x; }', 'pousse = true; else pousse = false; paye = x; }', reunion],
  ['R18', 'la seconde Poussée ne se voit pas', GA, 'x > 0 && x !== paye', 'x > paye', reunion],
  ['R19', 'payée une fois, elle se dit à chaque pouls', GA, 'frappe = false; pousse = false; fonte.fill(0);\n      }', 'frappe = false; fonte.fill(0);\n      }', reunion],
  ['R20', 'elle accuse la Poussée d\'une perte', TG, 'Ton Trésor a payé ta Poussée.', 'Ta Poussée a vidé ton Trésor.', reunion],
  // T : au pouls où le chiffre tombe, la perte la plus lourde ; et la faim du cœur (199 a)
  ['T1', 'une cause plus lourde attend deux pouls (forme d\'avant)', GA, 'c.poids > dit.cause.poids || ', '', ligne199],
  ['T2', 'ce que fait une rivale attend son tour', GA, ' || PREND.has(c.famille))', ')', ligne199],
  ['T3', 'Azur te coupe, et la ligne garde sa place', GA, 'new Set([FA.coupeElle, ', 'new Set([', ligne199],
  ['T4', 'Azur t\'use, et la ligne garde sa place', GA, 'FA.combat, FA.scalpel, FA.lampe]', 'FA.scalpel, FA.lampe]', ligne199],
  ['T5', 'le scalpel prend, et la ligne garde sa place', GA, 'FA.scalpel, FA.lampe]', 'FA.lampe]', ligne199],
  ['T6', 'la lampe brûle, et la ligne garde sa place', GA, 'FA.scalpel, FA.lampe]', 'FA.scalpel]', ligne199],
  ['T7', 'ta coupe à toi prend toujours la place', GA, 'FA.lampe]);', 'FA.lampe, FA.coupe]);', ligne199],
  ['T8', 'une cause plus légère prend la place', GA, 'c.poids > dit.cause.poids', 'c.poids > 0', ligne199],
  ['T9', 'la chute ne se compte que sur deux pouls (forme d\'avant)', GA, 'd1 = b.p === a.p - 1 && a.bon && b.bon ? b.s - a.s : 0', 'd1 = 0', ligne199],
  ['T10', 'la cause se cherche toujours deux pouls plus tôt', GA, 'let r = d2 > d1 ? e : b', 'let r = d2 > 0 ? e : b', ligne199],
  ['T11', 'la cause se cherche toujours au pouls d\'avant', GA, 'let r = d2 > d1 ? e : b', 'let r = b', ligne199],
  ['T12', 'une chute qui dure cache ce qu\'une rivale vient de faire', GA, 'if (la && r === e && !PREND.has(f - F))', 'if (false)', ligne199],
  ['T13', 'un tiers du gain ne se dit pas', GA, '(avant > 0 ? 3 * d >= avant : avant === 0)', '(avant === 0)', ligne199],
  ['T14', 'de ± 0 à − 1, rien', GA, 'avant > 0 ? 3 * d >= avant : avant === 0', 'avant > 0 && 3 * d >= avant', ligne199],
  ['T15', 'un gain négatif tombe dès 1 S', GA, 'avant > 0 ? 3 * d >= avant : avant === 0', 'avant > 0 ? 3 * d >= avant : true', ligne199],
  ['T16', 'il faut la moitié du gain', GA, '3 * d >= avant', '2 * d >= avant', ligne199],
  ['T17', 'un quart du gain suffit', GA, '3 * d >= avant', '4 * d >= avant', ligne199],
  ['T18', 'une ligne verte naît à un pouls où le chiffre baisse', GA, 'd2 <= -SEUIL_DIT && d1 <= 0', 'd2 <= -SEUIL_DIT', ligne199],
  ['T19', 'une ligne verte reste à une baisse de 1 S', GA, 'dit.cause.hausse && b.s > a.s) finir', 'dit.cause.hausse && b.s > a.s + 1) finir', ligne199],
  ['T20', '« dépense plus qu\'il ne gagne » à ± 0', EV, '${gain < 0 ? `Ton corps', '${gain <= 0 ? `Ton corps', ligne199],
  ['T21', '« ne reçoit rien » d\'un Trésor qui n\'est pas vide', EV, "${affame ? 'ton cœur ne reçoit rien' : 'peu de sucre arrive à ton cœur'}", 'ton cœur ne reçoit rien', ligne199],
  ['T22', '« a faim » d\'un Trésor qui n\'est pas vide', EV, ": affame ? 'Ton cœur a faim : il ne reçoit rien.' : 'Peu de sucre arrive à ton cœur.'", ": 'Ton cœur a faim : il ne reçoit rien.'", ligne199],
  ['T23', '« Pose un Appel » sans Appel libre', EV, "${libres > 0 ? ' Pose un Appel vers un flocon.' : ''}", ' Pose un Appel vers un flocon.', ligne199],
  ['T24', 'le conseil n\'est jamais donné', EV, "libres > 0 ? ' Pose un Appel vers un flocon.' : ''", "libres > 9 ? ' Pose un Appel vers un flocon.' : ''", ligne199],
  // (T3-1, décision 230 : motif refait, la mutation reste la même ; forme d'avant : « attend: coeurAttendCorps(…), libres: … », sans la coupe du trajet)
  ['T25', 'la feuille du cœur ne sait pas combien d\'Appels sont libres', HU, 'coupe: coeurCoupe(vue, feuille.rang | 0), libres: vue.jetons[JE_LIBRES], secondes:', 'coupe: coeurCoupe(vue, feuille.rang | 0), secondes:', ligne199],
  ['T26', 'l\'annonce ne sait pas combien d\'Appels sont libres', RE, ', libres: vue.jetons[JE_LIBRES], secondes:', ', secondes:', ligne199],
  ['T27', 'l\'annonce ne sait pas ton gain', RE, 'gain: rnd(vue.bilan[BI_SURPLUS]), ', '', ligne199],
  ['T28', 'au carnet, la phrase reste quand elle n\'est plus vraie', CA, 't >= courante.fin || !courante.tient()', 't >= courante.fin', ligne199],
  ['T29', 'une annonce sans `tient` s\'efface aussitôt', CA, 'TOUJOURS = () => true', 'TOUJOURS = () => false', ligne199],
  ['T30', 'l\'annonce ne dit pas jusqu\'à quand elle est vraie', RE, "{ cle: 'faim', texte: dite, tient: () => enPlace === dite }", "{ cle: 'faim', texte: dite }", ligne199],
  ['T31', 'l\'étiquette « ne reçoit rien » d\'un Trésor qui n\'est pas vide', LE, 'enPlace ? (affame ? COEUR_SANS_SUCRE : COEUR_PEU)', 'enPlace ? COEUR_SANS_SUCRE', ligne199],
  ['T32', 'l\'étiquette change de mots', EV, "COEUR_PEU = 'Peu de sucre arrive ici'", "COEUR_PEU = 'Peu de sucre ici'", ligne199],
  // I : le panneau et le portrait (194 a, b, c)
  ['I1', 'la jauge reste sous « le gain va au corps »', HU, 'montrer(ecJauge, !senSansJauge(ec.sens));', '', dits],   // (refait à T2b-12, 228 e ; avant : « rien n\'y arrive »)
  ['I2', 'le signe n\'a pas de nom pour un lecteur d\'écran', HU, "  ecOuvrir.setAttribute('aria-label', OUVRIR_GAIN_DIT);\n", '', dits],
  ['I3', 'le signe ne se touche que sur sa rangée', HU, 'height: calc(44px * var(--e, 1)); transform: translateY(-50%); }\n.hud .economie .cause', 'height: calc(20px * var(--e, 1)); transform: translateY(-50%); }\n.hud .economie .cause', dits],
  ['I4', 'une hausse de la couleur d\'une chute', HU, '.hud .gain[data-ton="hausse"] { color: #9be8b0; }', '.hud .gain[data-ton="hausse"] { color: #ffb3a2; }', dits],
  ['I5', 'au portrait, la rangée ne s\'ouvre pas', HU, "() => controle.bouton(gainB.getAttribute('data-touche') === '1' ? 'usure' : 'bilan'))", "() => {})", dits],   // (motif refondu, décision 251 c, 4)
  ['I6', 'l\'état du corps prend la place de « Cœur repu »', HU, "if (gain.ton === 'etat' && (!libre || b.alterne !== null)) return null;", "if (gain.ton === 'etat' && !libre) return null;", dits],
  ['I7', 'sous une menace, l\'état du corps cache l\'addition', HU, "if (gain.ton === 'etat' && (!libre || b.alterne !== null)) return null;", "if (gain.ton === 'etat' && b.alterne !== null) return null;", dits],
  ['I8', 'une cause s\'écrit sur « Cœur repu »', HU, 'o.place = p.gain; b.alterne = null; }', 'o.place = p.gain; }', dits],
  ['I9', 'sous une menace, la cause ne se dit pas', HU, 'gp !== null && gp.dansAddition ? gp.texte : b.addition', 'b.addition', dits],
  ['I10', 'au portrait, rien ne montre qu\'elle s\'ouvre', HU, '.hud .addition::after, .hud .gain::after { content: "›";', '.hud .addition::after, .hud .gain::after { content: "";', dits],
  ['I11', 'le panneau ne s\'élargit pas pour une cause longue', HU, '  if (ec.cause) w = Math.max(w, (longueur(ec.cause) + (ec.causeOu ? 2 : 0)) * 7 * e);\n', '', dits],   // (motif refondu, décision 251 c, 4)
  ['I12', 'au portrait, une puce d\'apparition peut la couvrir', HU, 'F[1] = m.gain !== null ? m.gain.place : P.alterne;', 'F[1] = P.alterne;', dits],
  ['I13', 'le Trésor garde ses mots d\'avant sans sa jauge', HU, 'ec.sens = sens; ec.jauge', 'ec.sens = 0; ec.jauge', dits],
  ['I14', 'au portrait large, [Poussée] reste sur une seconde rangée, sous le bas de la feuille', HU, 'repeat(auto-fill, minmax(96px, max-content))', 'repeat(3, max-content)', ['tests/fenetre-197.test.mjs']],
  ['I15', 'le cœur affamé, « Trésor plein : dépense-le » propose encore de le déplacer, ce qui est gratuit', HU, ' && deplacerCoute(vue.coeurs) ? 4 : 0', ' ? 4 : 0', ['tests/coeur-ordonne-186.test.mjs']],
  ['I16', 'à deux pouls sans sucre, il se dit déjà gratuit', HU, 'CO_FAIM] < PAS_GRATUIT)', 'CO_FAIM] < PAS_GRATUIT - 1)', ['tests/coeur-ordonne-186.test.mjs']],
  ['I17', 'un seul cœur affamé suffit à taire l\'autre', HU, 'CO_FAIM] < PAS_GRATUIT) return true; return false; };', 'CO_FAIM] >= PAS_GRATUIT) return false; return true; };', ['tests/coeur-ordonne-186.test.mjs']],
  // P : les phrases, une à une
  ['P1', 'écrit « Ton corps grossit »', TG, '\'Ton corps grandit\'', '\'Ton corps grossit\'', dits],
  ['P2', 'écrit « Ton corps gagne du sucre »', TG, '\'Ton corps garde du sucre\'', '\'Ton corps gagne du sucre\'', dits],
  ['P3', 'écrit « Ton corps grandit »', TG, '\'Ton corps épaissit\'', '\'Ton corps grandit\'', dits],
  ['P4', 'écrit « Ton corps va bien »', TG, '\'Ton corps tient\'', '\'Ton corps va bien\'', dits],
  ['P5', 'écrit « Ton corps meurt »', TG, '\'Ton corps maigrit\'', '\'Ton corps meurt\'', dits],
  ['P6', 'écrit « Ton corps puise dans ton Trésor »', TG, '\'Ton corps puise dans son sucre\'', '\'Ton corps puise dans ton Trésor\'', dits],
  ['P7', 'écrit « s »', TG, '${n > 1 ? \'s\' : \'\'}', 's', dits],
  ['P8', 'écrit « (-cellules).replace »', TG, '(cellules).replace', '(-cellules).replace', dits],
  ['P9', 'écrit « Trésor plein à t »', TG, '`Trésor monte à ${t}`', '`Trésor plein à ${t}`', dits],
  ['P10', 'écrit « Trésor vide à t »', TG, '`Trésor baisse à ${t}`', '`Trésor vide à ${t}`', dits],
  ['P11', 'écrit « Trésor tient t »', TG, '`Trésor reste à ${t}`', '`Trésor tient ${t}`', dits],
  ['P12', 'écrit « Trésor t : il ne prend rien »', TG, '\'le gain va au corps\', \'le corps garde', '\'il ne prend rien\', \'le corps garde', dits],   // (refait à T2b-12, 228 e)
  ['P13', 'écrit au téléphone la phrase entière', TG, '(etroit && senSansJauge(sens)) || ', '', dits],   // (refait à T2b-12, 228 e)
  ['P14', 'écrit « Détail »', TG, '\'Détail ›\'', '\'Détail\'', dits],
  ['P15', 'écrit « Ouvrir »', TG, '\'Ouvrir le détail de ton gain\'', '\'Ouvrir\'', dits],
  ['P16', 'écrit « de gauche , du bas à droite »', TG, '\'de droite\', \'du bas à droite\'', '\'de gauche\', \'du bas à droite\'', dits],
  ['P17', 'écrit « du haut , du bas à gauche , de gauche , du haut à gauche , du bas »', TG, '\'du bas\', \'du bas à gauche\', \'de gauche\', \'du haut à gauche\', \'du haut\'', '\'du haut\', \'du bas à gauche\', \'de gauche\', \'du haut à gauche\', \'du bas\'', dits],
  ['P18', 'écrit « du début : nom »', TG, '\'de départ\' : nom', '\'du début\' : nom', dits],
  ['P19', 'écrit « le plus gros : nom === NOMS_FLOCON.sous »', TG, '\'riche\' : nom === NOMS_FLOCON.sous', '\'le plus gros\' : nom === NOMS_FLOCON.sous', dits],
  ['P20', 'écrit « du cœur : DE_LIEU »', TG, '\'sous ton cœur\' : DE_LIEU', '\'du cœur\' : DE_LIEU', dits],
  ['P21', 'écrit « nom === NOMS_FLOCON.depart ? le : ton »', TG, '`${nom === NOMS_FLOCON.depart ? \'ton\' : \'le\'}', '`${nom === NOMS_FLOCON.depart ? \'le\' : \'ton\'}', dits],
  ['P22', 'écrit « à ton nomFlocon(nom) : à ton nomFlocon(nom) »', TG, '`à ton ${nomFlocon(nom)}` : `au ${nomFlocon(nom)}`', '`à ton ${nomFlocon(nom)}` : `à ton ${nomFlocon(nom)}`', dits],
  ['P23', 'écrit « [ la gauche , le bas à droite , le bas , le bas à gauche , la droite »', TG, '[\'la droite\', \'le bas à droite\', \'le bas\', \'le bas à gauche\', \'la gauche\'', '[\'la gauche\', \'le bas à droite\', \'le bas\', \'le bas à gauche\', \'la droite\'', dits],
  ['P24', 'écrit « , versOu(lieu) »', TG, '`, surtout ${versOu(lieu)}`', '`, ${versOu(lieu)}`', dits],
  ['P25', 'écrit « [ presque vide , coupé de toi »', TG, '[\'vide\', \'coupé de toi\'', '[\'presque vide\', \'coupé de toi\'', dits],
  ['P26', 'écrit « loin de toi , perdu »', TG, '\'coupé de toi\', \'perdu\'', '\'loin de toi\', \'perdu\'', dits],
  ['P27', 'écrit « oublié , se vide »', TG, '\'perdu\', \'se vide\'', '\'oublié\', \'se vide\'', dits],
  ['P28', 'écrit « s épuise , moins tenu »', TG, '\'se vide\', \'moins tenu\'', '\'s\\\'épuise\', \'moins tenu\'', dits],
  ['P29', 'écrit « moins de cellules , partagé »', TG, '\'moins tenu\', \'partagé\'', '\'moins de cellules\', \'partagé\'', dits],
  ['P30', 'écrit « volé , donne moins »', TG, '\'partagé\', \'donne moins\'', '\'volé\', \'donne moins\'', dits],
  ['P31', 'écrit « partagé , est plein »', TG, '\'partagé\', \'donne moins\'', '\'partagé\', \'est plein\'', dits],
  ['P32', 'écrit « [ Tes veines coûtent plus , Ton corps a grandi , Ton corps coûte plus  »', TG, '[\'Tes veines ont épaissi\', \'Ton corps a grandi\', \'Ton corps coûte plus\']', '[\'Tes veines coûtent plus\', \'Ton corps a grandi\', \'Ton corps coûte plus\']', dits],
  ['P33', 'écrit « [ Tes veines ont épaissi , Tu as grandi , Ton corps coûte plus ] »', TG, '[\'Tes veines ont épaissi\', \'Ton corps a grandi\', \'Ton corps coûte plus\']', '[\'Tes veines ont épaissi\', \'Tu as grandi\', \'Ton corps coûte plus\']', dits],
  ['P34', 'écrit « [ Tes veines ont épaissi , Ton corps a grandi , Entretien plus cher ] »', TG, '[\'Tes veines ont épaissi\', \'Ton corps a grandi\', \'Ton corps coûte plus\']', '[\'Tes veines ont épaissi\', \'Ton corps a grandi\', \'Entretien plus cher\']', dits],
  ['P35', 'écrit « Moins de sucre au sol »', TG, '() => \'Moins de restes au sol\'', '() => \'Moins de sucre au sol\'', dits],
  ['P36', 'écrit « Moins volé à nomSouche(c.souche) »', TG, '`Moins pris à ${nomSouche(c.souche)}`', '`Moins volé à ${nomSouche(c.souche)}`', dits],
  ['P37', 'écrit « Moins de rivales »', TG, '\'Moins pris aux rivales\'', '\'Moins de rivales\'', dits],
  ['P38', 'écrit « c.souche === 0 ? Usé »', TG, 'c.souche === 0 ? \'Usé au contact\'', 'c.souche === 0 ? \'Usé\'', dits],
  ['P39', 'écrit « un bout deElle(c) : souche(c) ), c »', TG, '`${BRAS_COUPE} ${deElle(c)}` : souche(c)}`), c', '`un bout ${deElle(c)}` : souche(c)}`), c', dits],   // (motif refondu, décision 251 c, 4)
  ['P40', 'écrit « nomSouche(c.souche) t a mordu »', TG, '`${nomSouche(c.souche)} t\'a coupé`', '`${nomSouche(c.souche)} t\'a mordu`', dits],
  ['P41', 'écrit « On t a coupé »', TG, '\'Une rivale t\\\'a coupé\'', '\'On t\\\'a coupé\'', dits],
  ['P42', 'écrit « Une coupe »', TG, '() => \'Ta coupe\'', '() => \'Une coupe\'', dits],
  ['P43', 'écrit « Des cellules meurent , () »', TG, '() => \'Des cellules maigrissent\', ()', '() => \'Des cellules meurent\', ()', dits],
  ['P44', 'écrit « Fragment perdu »', TG, '() => \'Fragment coupé de toi\'', '() => \'Fragment perdu\'', dits],
  ['P45', 'écrit « Bras perdu »', TG, '() => \'Bras rétracté\'', '() => \'Bras perdu\'', dits],
  ['P46', 'écrit « Le scalpel t a coupé »', TG, '() => \'Le scalpel t\\\'a pris\'', '() => \'Le scalpel t\\\'a coupé\'', dits],
  ['P47', 'écrit « Ton cœur a payé , () »', TG, '() => \'Ton cœur s\\\'est déplacé\', ()', '() => \'Ton cœur a payé\', ()', dits],
  ['P48', 'écrit « Cellules mortes »', TG, '() => \'Cellules isolées mortes\'', '() => \'Cellules mortes\'', dits],
  ['P49', 'écrit « Second cœur perdu »', TG, '() => \'Second cœur fondu\'', '() => \'Second cœur perdu\'', dits],
  ['P50', 'écrit « te nourrit : c.part S »', TG, 'nomFlocon(c.nom))} te nourrit : +\\u00a0${c.part}\\u00a0S`', 'nomFlocon(c.nom))} te nourrit : ${c.part} S`', dits],   // (motif refondu, lot T3-6 : la forme courte du téléphone le dit aussi)
  ['P51', 'écrit « : 9 S », sans dire que c\'est de moins', TG, '(c)} : ${N}\\u00a0${c.part}\\u00a0S`', '(c)} : ${c.part} S`', dits],
  ['P52', 'écrit « Ton corps le recoud. »', TG, '\'Pose un Appel dessus : ton corps le recoud.\'', '\'Ton corps le recoud.\'', dits],
  ['P53', 'écrit « est vide , Attends. »', TG, 'est vide`, \'Pose un Appel sur un autre flocon.\'', 'est vide`, \'Attends.\'', dits],
  ['P54', 'écrit « est coupé de ton cœur , Tes cellules y sont. »', TG, ' de ton cœur`, `Tes cellules y sont, mais rien ne te revient.', ' de ton cœur`, `Tes cellules y sont.', dits],   // (motif refondu, décision 258 b : une colonie est « coupée »)
  ['P55', 'écrit « Tu as perdu article(c.nom) »', TG, '`Tu ne tiens plus ${article(c.nom)}`', '`Tu as perdu ${article(c.nom)}`', dits],
  ['P56', 'écrit « s épuise , Une partie »', TG, 'se vide`, \'Une partie', 's\'épuise`, \'Une partie', dits],
  ['P57', 'écrit « Il n y reste rien. »', TG, '\'Une partie de tes cellules n\\\'y trouve plus de sucre.\'', '\'Il n\\\'y reste rien.\'', dits],
  ['P58', 'écrit « Tu tiens moins article(c.nom) »', TG, '`Tu as moins de cellules sur ${article(c.nom)}`', '`Tu tiens moins ${article(c.nom)}`', dits],
  ['P59', 'écrit « Une rivale vole au(c.nom) »', TG, '`Une rivale mange aussi ${au(c.nom)}`', '`Une rivale vole ${au(c.nom)}`', dits],
  ['P60', 'écrit « Chasse-la. »', TG, '\'Ce qu\\\'elle y prend, tu ne l\\\'as pas.\'', '\'Chasse-la.\'', dits],
  ['P61', 'écrit « te donne moins »', TG, 'te donne # S de moins`', 'te donne moins`', dits],
  ['P62', 'écrit « Il se vide. »', TG, '\'Tes cellules y sont pleines : elles boivent moins. Ce sucre reste au flocon.\'', '\'Il se vide.\'', dits],
  ['P63', 'écrit «  »', TG, '\'Une veine épaisse coûte plus à ton corps.\'', '\'\'', dits],
  ['P64', 'écrit «  »', TG, '\'Chaque cellule de plus coûte un peu de sucre.\'', '\'\'', dits],
  ['P65', 'écrit « Ton corps coûte plus »', TG, '\'Ton corps coûte plus, cellules et veines\'', '\'Ton corps coûte plus\'', dits],
  ['P66', 'écrit « Les restes au sol te donnent moins »', TG, '\'Les restes au sol te donnent # S de moins\'', '\'Les restes au sol te donnent moins\'', dits],
  ['P67', 'écrit « Tu perds # S »', TG, '`Tu prends # S de moins', '`Tu perds # S', dits],
  ['P68', 'écrit « au contact »', TG, '\'au contact d\\\'une rivale\'', '\'au contact\'', dits],
  ['P69', 'écrit « Tes cellules meurent »', TG, '`Tes cellules s\'usent', '`Tes cellules meurent', dits],
  ['P70', 'écrit « Une coupe deElle(c) t a coûté »', TG, '`Une coupe ${deElle(c)} t\'a pris des cellules', '`Une coupe ${deElle(c)} t\'a coûté', dits],
  ['P71', 'écrit « Ta coupe t a coûté »', TG, '`Ta coupe a laissé des cellules au sol', '`Ta coupe t\'a coûté', dits],
  ['P72', 'écrit « Des cellules meurent surtout »', TG, '`Des cellules maigrissent${surtout', '`Des cellules meurent${surtout', dits],
  ['P73', 'écrit « Nourris-les. »', TG, '\'Mal nourries, elles brûlent leur matière.\'', '\'Nourris-les.\'', dits],
  ['P74', 'écrit « Un fragment coupé de ton cœur meurt »', TG, '`Un fragment coupé de ton cœur se vide', '`Un fragment coupé de ton cœur meurt', dits],
  ['P75', 'écrit « Ton bras se vide »', TG, '\'Ton bras rétracté se vide\'', '\'Ton bras se vide\'', dits],
  ['P76', 'écrit « Il te rend sa matière. »', TG, '\'Il te rend une part de sa matière et brûle le reste.\'', '\'Il te rend sa matière.\'', dits],
  ['P77', 'écrit « Le scalpel t a pris »', TG, '`Le scalpel t\'a pris des cellules', '`Le scalpel t\'a pris', dits],
  ['P78', 'écrit « Ton cœur bouge , Chaque pas »', TG, '\'Ton cœur s\\\'est déplacé\', \'Chaque pas', '\'Ton cœur bouge\', \'Chaque pas', dits],
  ['P79', 'écrit « Chaque pas est gratuit. »', TG, '\'Chaque pas prend 2 S à son Trésor.\'', '\'Chaque pas est gratuit.\'', dits],
  ['P80', 'écrit « Des cellules sont mortes »', TG, '\'Des cellules isolées sont mortes\'', '\'Des cellules sont mortes\'', dits],
  ['P81', 'écrit « Leur matière est perdue. »', TG, '\'Leur matière est tombée au sol.\'', '\'Leur matière est perdue.\'', dits],
  ['P82', 'écrit « Ton second cœur est mort »', TG, '\'Ton second cœur a fondu\'', '\'Ton second cœur est mort\'', dits],
  ['P83', 'écrit «  »', TG, '\'Son Trésor n\\\'avait plus de place dans le premier : le reste a brûlé.\'', '\'\'', dits],
  ['P84', 'écrit « te nourrit : c.part S »', TG, 'te nourrit : ${c.part} S de plus`', 'te nourrit : ${c.part} S`', dits],
  ['P85', 'écrit « Ton corps y est allé. »', TG, '\'Ton Appel t\\\'y a mené.\'', '\'Ton corps y est allé.\'', dits],
  ['P86', 'écrit « quoi : c.part S »', TG, '`${quoi} : ${c.part} S de moins`', '`${quoi} : ${c.part} S`', dits],
  ['P87', 'écrit « S gagnés vont à ton corps et à ton Trésor. »', TG, 'S gagnés restent dans ton corps.`', 'S gagnés vont à ton corps et à ton Trésor.`', dits],
  ['P88', 'écrit « ton Trésor : ton Trésor . »', TG, 'vont à ${deux ? \'tes deux Trésors\' : \'ton Trésor\'}.`', 'vont à ${deux ? \'ton Trésor\' : \'ton Trésor\'}.`', dits],
  ['P89', 'écrit « ton Trésor en prend : ton Trésor en prend »', TG, '\'tes deux Trésors en prennent\' : \'ton Trésor en prend\'', '\'ton Trésor en prend\' : \'ton Trésor en prend\'', dits],
  ['P90', 'écrit « tresor > 1e9 »', TG, 'tresor >= gain', 'tresor > 1e9', dits],
  ['P91', 'écrit « Rien n arrive à ton Trésor. »', TG, '\'Rien n\\\'arrive à ton Trésor : ton corps boit le sucre avant ton cœur.\'', '\'Rien n\\\'arrive à ton Trésor.\'', dits],
  ['P92', 'écrit « terme valeur S »', TG, '`${terme} ${signe(valeur)} S', '`${terme} ${valeur} S', dits],
  ['P93', 'écrit « · quoi x S »', TG, '`· ${quoi} : ${x} S', '`· ${quoi} ${x} S', dits],
  ['P94', 'écrit « sol: sol »', TG, 'sol: \'restes au sol\'', 'sol: \'sol\'', dits],
  ['P95', 'écrit « tissu: veines , veines: cellules »', TG, 'tissu: \'cellules\', veines: \'veines\'', 'tissu: \'veines\', veines: \'cellules\'', dits],
  ['P96', 'écrit « pompe: combat , combat: pompe du cœur »', TG, 'pompe: \'pompe du cœur\', combat: \'combat\'', 'pompe: \'combat\', combat: \'pompe du cœur\'', dits],
  ['P97', 'écrit « maigre: cellules mortes »', TG, 'maigre: \'cellules qui maigrissent\'', 'maigre: \'cellules mortes\'', dits],
  ['P98', 'écrit « delie: fragment »', TG, 'delie: \'fragment coupé de ton cœur\'', 'delie: \'fragment\'', dits],
  ['P99', 'écrit « rendue: bras »', TG, 'rendue: \'bras rétracté\'', 'rendue: \'bras\'', dits],
  ['P100', 'écrit « coeur: cœur »', TG, 'coeur: \'pas de ton cœur\'', 'coeur: \'cœur\'', dits],
  ['P101', 'écrit « scalpel: coupe »', TG, 'scalpel: \'scalpel\'', 'scalpel: \'coupe\'', dits],
  ['P102', 'écrit « coupe: coupe »', TG, 'coupe: \'ta coupe\'', 'coupe: \'coupe\'', dits],
  ['P103', 'écrit « isolee: cellules mortes »', TG, 'isolee: \'cellules isolées mortes\'', 'isolee: \'cellules mortes\'', dits],
  ['P104', 'écrit « trop: second cœur »', TG, 'trop: \'second cœur fondu\'', 'trop: \'second cœur\'', dits],
  ['P105', 'écrit « usure: usure »', TG, 'usure: \'usure au contact\'', 'usure: \'usure\'', dits],
  ['P106', 'écrit « coupé par une rivale »', TG, '`coupé par ${s > 0 ? nomSouche(s) : \'une rivale\'}`', '`coupé par une rivale`', dits],   // (décision 244 ; avant : « coupe d'une rivale »)
  ['P107', 'écrit « pris: pris par elles , cede: pris aux rivales »', TG, 'pris: \'pris aux rivales\', cede: \'pris par elles\'', 'pris: \'pris par elles\', cede: \'pris aux rivales\'', dits],
  ['P108', 'écrit « pris: pris par nomSouche(s) , cede: pris à nomSouche(s) »', TG, '{ pris: `pris à ${nomSouche(s)}`, cede: `pris par ${nomSouche(s)}` }', '{ pris: `pris par ${nomSouche(s)}`, cede: `pris à ${nomSouche(s)}` }', dits],
  ['P109', 'écrit « le flocon »', TG, '\'un flocon\', \'un flocon riche\'', '\'le flocon\', \'un flocon riche\'', dits],
  ['P110', 'écrit « un gros flocon »', TG, '\'un flocon\', \'un flocon riche\'', '\'un flocon\', \'un gros flocon\'', dits],
  ['P111', 'écrit « un flocon » dans la phrase', TG, '\'un de tes flocons\', \'un de tes flocons riches\'', '\'un flocon\', \'un de tes flocons riches\'', dits],
  ['P112', 'écrit « un flocon riche » dans la phrase', TG, '\'un de tes flocons\', \'un de tes flocons riches\'', '\'un de tes flocons\', \'un flocon riche\'', dits],
  ['P113', 'écrit « mange aussi au flocon » sans dire lequel', TG, '`à ${article(nom)}`', '\'au flocon\'', dits],
  ['P114', 'écrit « Brûlé par le scalpel »', TG, '\'Brûlé par la lampe\'', '\'Brûlé par le scalpel\'', dits],
  ['P115', 'écrit « Une carte »', TG, '\'Carte exprimée\'', '\'Une carte\'', dits],
  ['P116', 'écrit « Le sel ronge »', TG, '\'Le sel brûle tes cellules\', () => \'Un', '\'Le sel ronge\', () => \'Un', dits],
  ['P117', 'écrit « Cœur perdu »', TG, '\'Un de tes cœurs est mort\',\n];', '\'Cœur perdu\',\n];', dits],
  ['P118', 'écrit « Tes cellules ont brûlé » sans la lampe', TG, '`Tes cellules ont brûlé sous la lampe', '`Tes cellules ont brûlé', dits],
  ['P119', 'écrit « Tout brûle. »', TG, '\'Tout ce qui pousse sous elle brûle, sauf les cœurs.\'', '\'Tout brûle.\'', dits],
  ['P120', 'écrit « Une carte est exprimée »', TG, '\'Ta carte est exprimée\'', '\'Une carte est exprimée\'', dits],
  ['P121', 'écrit « Elle est gratuite. »', TG, '\'Son prix est pris à ton Trésor.\'', '\'Elle est gratuite.\'', dits],
  ['P122', 'écrit « Le sel te ronge »', TG, '[\'Le sel brûle tes cellules\', \'\']', '[\'Le sel te ronge\', \'\']', dits],
  ['P123', 'écrit « Un cœur est mort »', TG, '[\'Un de tes cœurs est mort\', \'Son', '[\'Un cœur est mort\', \'Son', dits],
  ['P124', 'écrit « Son Trésor est perdu. »', TG, '\'Son Trésor est tombé au sol.\'', '\'Son Trésor est perdu.\'', dits],
  ['P125', 'écrit « lampe: feu »', TG, 'lampe: \'lampe\'', 'lampe: \'feu\'', dits],
  ['P126', 'écrit « gene: carte »', TG, 'gene: \'carte exprimée\'', 'gene: \'carte\'', dits],
  ['P127', 'écrit « coeurMort: cœur mort »', TG, 'coeurMort: \'Trésor d\\\'un cœur mort\'', 'coeurMort: \'cœur mort\'', dits],
  ['P128', 'écrit « autre: arrondi »', TG, 'autre: \'autres pertes\'', 'autre: \'arrondi\'', dits],
  ['P129', 'le signe et son nombre se séparent au bout d\'une ligne', TG, '(c)} : ${N}\\u00a0${c.part}\\u00a0S`', '(c)} : ${N} ${c.part} S`', dits],
];

const args = process.argv.slice(2), pos = args.filter(a => !a.startsWith('--'));
const opts = { json: false, verifier: false, seules: null };
let ok = pos.length === 1;
for (const a of args.filter(x => x.startsWith('--'))) {
  if (a === '--json') opts.json = true;
  else if (a === '--verifier') opts.verifier = true;
  else if (/^--seules=[\w,]+$/.test(a)) opts.seules = a.slice(9).split(',');
  else ok = false;
}
const usage = () => { console.error('usage : node tools/sondes/mutations-t2b3a.mjs <copie> [--json] [--seules=A1,D2,…] | <dépôt> --verifier [--json]'); process.exit(2); };
if (!ok || !existsSync(join(pos[0], 'src'))) usage();
const R = realpathSync(pos[0]), MOI = realpathSync(fileURLToPath(new URL('../..', import.meta.url)));
if (!opts.verifier && R === MOI) { console.error('mutations-t2b3a : le dépôt lui-même est refusé ; donner une copie jetable (git worktree add --detach …)'); process.exit(2); }
const liste = MUTATIONS.filter(m => !opts.seules || opts.seules.includes(m[0]));
if (opts.seules && liste.length !== opts.seules.length) usage();

let code = 0;
const compte = (s, a) => s.split(a).length - 1;
for (const [id, nom, fichier, motif, remplacement, essais] of liste) {
  const p = join(R, fichier), avant = readFileSync(p, 'utf8'), n = compte(avant, motif);
  if (opts.verifier || n !== 1) {
    const c = n === 1 ? compileApres(fichier, avant.replace(motif, remplacement)) : { compile: false, erreur: null };
    if (n !== 1 || !c.compile) code = 1;
    const l = { id, nom, fichier, essais, motifs: n, compile: c.compile, erreur: c.erreur };
    console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : motif trouvé ${n} fois dans ${fichier}${c.compile ? '' : ` ; le texte muté ne se lit pas (${c.erreur ?? 'motif absent'})`}`);
    continue;
  }
  const mute = avant.replace(motif, remplacement), lu = compileApres(fichier, mute);
  writeFileSync(p, mute);
  let r;
  try { r = spawnSync(process.execPath, ['--test', ...essais], { cwd: R, encoding: 'utf8', timeout: 900000 }); }
  finally { writeFileSync(p, avant); }
  const j = avecCompilation(jugerEssais(r.stdout), lu), l = { id, nom, fichier, essais, motifs: 1, tests: j.tests, echecs: j.echecs, prise: j.prise, invalide: j.invalide, noms: (r.stdout ?? '').split('\n').filter(x => x.startsWith('not ok')).map(x => x.slice(0, 120)) };
  if (!l.prise) code = 1;
  console.log(opts.json ? JSON.stringify(l) : `${id} ${nom} : ${l.echecs} échec(s) sur ${l.tests} — ${verdictMutation(l)}${l.noms.length ? ' ; ' + l.noms.join(' | ') : ''}`);
}
process.exit(code);

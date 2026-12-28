// T2b-23, décision 260 (d) : la carte de fin dit-elle vrai de tes parades ? De vraies parties, un joueur d'un plan ; tes coupes chez Azur, et ses coupes annoncées qui tombent, relues aux événements, sans src/logique/coups.js.
//   nice -n 10 node tools/sondes/carte-fin-260.mjs <plan,plan> <a-b>
// Une ligne par partie : `issue`, `tic` ; `coupes`, tes coupes qui ont tué ou entaillé chez elle ; `tombees`, celles après lesquelles sa coupe annoncée est tombée dans la seconde (rivale.js, suivreAnnonces, une fois ses corps
// recomposés) ; `parades`, ce qu'en dit la règle au champ 54 ; `utiles`, les parades qui lui ont pris du S ; `mordues`, les cellules que ta Morsure a tuées ; `merci` (CJ_CEDE, CJ_MORD) ; `carte`, ses lignes.
import { pathToFileURL } from 'node:url';
import { partieEcranJ2 } from '../arene-ecran.mjs';
import { evenements } from '../../src/jeu/partie.js';
import { creerSuiviAzur, suivreAzur } from '../../src/interface/vue-ecran.js';
import { carteFinLieuModele } from '../../src/interface/ecran-j2.js';
import { rangLieu } from '../../src/interface/textes/campagne.js';
import { CJ_COUPES, CJ_FORT_S, GENRES_INTENTION, morduesDe, merciDe, paradesDe, pareesUtilesDe } from '../../src/interface/lecteur-trame.js';
import { joueurDePlan } from './plans-contact.mjs';

const SUITE = 11;
export function mesurerCarte(plan, graine, { duree = null } = {}) {
  const s = creerSuiviAzur(), r = { quoi: 'carte', plan, graine, issue: null, tic: null, coupes: 0, tombees: 0, parades: 0, utiles: 0, mordues: 0, merci: 0, carte: [] }; const miennes = [];
  const p = partieEcranJ2('contact', graine, {
    duree, decider: joueurDePlan(plan),
    voir: vue => { suivreAzur(vue, s); const C = vue.coups; if (C[CJ_FORT_S] >= 0) { r.coupes = C[CJ_COUPES]; r.parades = paradesDe(C); r.utiles = pareesUtilesDe(C); r.mordues = morduesDe(C); r.merci = merciDe(C); } },
    suivre: P => {
      for (const e of evenements(P)) {
        if (e.type === 'coupe' && e.org === 2 && e.attaquant === 1 && e.cellules > 0) miennes.push(e.tic);
        if (e.type === 'annonceTombee' && e.org === 2 && e.genre === GENRES_INTENTION.coupeEtrangere) { const k = miennes.findIndex(t => e.tic - t <= SUITE); if (k >= 0) { r.tombees++; miennes.splice(k, 1); } }
      }
    },
  });
  r.issue = p.issue.etat; r.tic = p.issue.tic; r.carte = carteFinLieuModele({ rang: rangLieu('contact'), cause: p.issue.etat === 'gagne' ? 'objectif' : p.issue.cause ?? 'finDatee', tic: p.issue.tic, pic: 0, choix: s.choix, azur: s }).lignes.slice(3); return r;
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [, , plans = '', graines = ''] = process.argv, q = /^(\d+)-(\d+)$/.exec(graines); if (q === null) { console.error('usage : node tools/sondes/carte-fin-260.mjs <plans> <a-b>'); process.exit(2); }
  for (const plan of plans.split(',')) for (let g = +q[1]; g <= +q[2]; g++) console.log(JSON.stringify(mesurerCarte(plan, g)));
}

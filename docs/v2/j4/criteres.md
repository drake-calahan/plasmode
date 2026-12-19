# Registre des critères du jalon 4

Table rendue de `docs/v2/j4/criteres.json` par `node tools/verif-j4.mjs --criteres-md` (lot K4) ; ne pas la modifier à
la main : on change le JSON, puis on rend la table. Un essai de `npm test` (tests/j4-pilotage.test.mjs) refuse un
critère du cahier absent du registre et une table qui ne suit pas le JSON. États : « a faire », « en cours », « passe », « echoue », « date », « arrete ».
Les colonnes valeur, intervalle, charge, run et commit se remplissent au verdict de chaque critère (contrôle final Z4).

| Critère | Titre | Partie | Lot | Commande | État | Valeur | Intervalle | Charge | Run | Commit |
|---|---|---|---|---|---|---|---|---|---|---|
| J4-01 | Le troisième nutriment M circule sur le réseau de D ≥ 100 | 1 | L11 | tests/j4-mineraux.test.mjs | a faire | — | — | — | — | — |
| J4-02 | Le noir : vue à 6 cellules, sans tache, odeurs au-delà | 1 | L11 | tests/j4-noir.test.mjs | a faire | — | — | — | — | — |
| J4-03 | Expression en M et tissu blindé payé en M | 1 | L12 | tests/j4-expression-m.test.mjs | a faire | — | — | — | — | — |
| J4-04 | Carcasses et portée d'enzymes de la Glande | 1 | L13 | tests/j4-glande.test.mjs | a faire | — | — | — | — | — |
| J4-05 | Sporange, semer et spores | 1 | L13 | tests/j4-spores.test.mjs | a faire | — | — | — | — | — |
| J4-06 | Kyste, sortie du kyste et jets de vapeur | 1 | L14 | tests/j4-kyste.test.mjs | a faire | — | — | — | — | — |
| J4-07 | Conduits et chasses | 1 | L15 | tests/j4-conduits.test.mjs | a faire | — | — | — | — | — |
| J4-08 | Export, glucose et seuil φ = 3 | 1 | L16, BT4 | tests/j4-reserve.test.mjs | a faire | — | — | — | — | — |
| J4-09 | Moisissure : règle du corps et spores | 1 | L16, BT4 | tests/j4-moisissure.test.mjs ; tests/j4-moisissure-souche.test.mjs | a faire | — | — | — | — | — |
| J4-10 | Biofilm : règle du corps et égalisation | 1 | L17 | tests/j4-biofilm.test.mjs ; tests/j4-biofilm-souche.test.mjs | a faire | — | — | — | — | — |
| J4-11 | Matière exacte à K = 3 avec chasses, export, glucose, Moisissure, Biofilm, spores et kystes | 1 | L11, L17 | tests/j4-matiere.test.mjs ; tests/matiere.test.mjs ; tests/rivales-matiere.test.mjs ; tools/verif-dedale.mjs | a faire | — | — | — | — | — |
| J4-12 | Boucles tenues sur 100 graines avec un corps qui pousse | 1 | R0, BT4 | tools/arene.mjs | a faire | — | — | — | — | — |
| J4-13 | Anneau à contretemps qui tient et reroute | 2 | R0, L17, BT4 | tools/sondes/anneau-deux-coeurs.mjs ; tests/j4-anneau.test.mjs ; tools/arene.mjs | a faire | — | — | — | — | — |
| J4-14 | Solveur DIC remesuré à K = 3, et coût du tic à 7 000 cellules | 1 | C0, L11, O4, L17, BC4 | tools/perf.mjs --j1 --K ; tools/perf.mjs --fil --scene | a faire | — | — | — | — | — |
| J4-15 | Fantôme à 7 000 cellules et K = 3, et dette J3-15 | 1 | C0b, L13, C4, BC4 | tools/fantome-local.mjs | a faire | — | — | — | — | — |
| J4-16 | État déclaré, instantanés, sauvegarde, trame et état porté type | 1 | K4 | tests/determinisme.test.mjs ; tests/j4-sauvegarde.test.mjs ; tests/j4-trame.test.mjs ; tests/j4-porte-type.test.mjs | a faire | — | — | — | — | — |
| J4-17 | État porté type et lieu lancé seul | 3 | K4, L11, L14 | tests/j4-porte-type.test.mjs ; tests/j4-lieu-seul.test.mjs ; tools/arene.mjs --lieu <nom> | a faire | — | — | — | — | — |
| J4-18 | Délai du signal exact | 2 | L15 | tests/j4-signal.test.mjs | a faire | — | — | — | — | — |
| J4-19 | Commandes de terrain retardées et file | 2 | L15 | à écrire par son lot (cahier du J4, J4-19) | a faire | — | — | — | — | — |
| J4-20 | La chasse fait tomber les ordres lointains | 2 | L15 | à écrire par son lot (cahier du J4, J4-20) | a faire | — | — | — | — | — |
| J4-21 | Ganglion | 2 | L15 | tests/j4-ganglion-nerf.test.mjs | a faire | — | — | — | — | — |
| J4-22 | Réflexes : déclencheur, front montant, délai, coût, exemption | 2 | L15 | tests/j4-reflexes.test.mjs | a faire | — | — | — | — | — |
| J4-23 | Nerf | 2 | L16 | à écrire par son lot (cahier du J4, J4-23) | a faire | — | — | — | — | — |
| J4-24 | Myéline et Réflexe médullaire | 2 | L16 | tools/alleles.mjs | a faire | — | — | — | — | — |
| J4-25 | Conduction : au moins 30 % de cellules sauvées | 2 | L16 | tools/conduction.mjs | a faire | — | — | — | — | — |
| J4-26 | Phase des relais : règle et aperçu | 2 | L17 | tests/j4-phase-relais.test.mjs | a faire | — | — | — | — | — |
| J4-27 | Niche de la phase des relais | 2 | L17 | à écrire par son lot (cahier du J4, J4-27) | a faire | — | — | — | — | — |
| J4-28 | Réflexes stylisés, dits au joueur | 2 | L15 | à écrire par son lot (cahier du J4, J4-28) | a faire | — | — | — | — | — |
| J4-29 | Avec réflexes, le Scripté gagne au moins 15 % sur les lieux 15 à 17 | 2 | L15, L16, L17 | à écrire par son lot (cahier du J4, J4-29) | a faire | — | — | — | — | — |
| J4-30 | Coût du signal et des réflexes | 2 | L15, C4 | tools/cout-entrelace.mjs | a faire | — | — | — | — | — |
| J4-31 | Léviathan : souche, règles tordues et retour | 3 | L12 | tests/j4-leviathan.test.mjs | a faire | — | — | — | — | — |
| J4-32 | Nécessités du lieu 12 : le Siège sous Blindage | 3 | L12 | tests/j4-siege-blindage.test.mjs | a faire | — | — | — | — | — |
| J4-33 | Bandes et coût de décision des souches neuves | 3 | C4, BT4 | tools/arene.mjs --critere j4-33 ; tools/perf.mjs --rivales --raid | a faire | — | — | — | — | — |
| J4-34 | Grand bac : Humeur par paire, actes entre rivales, Vigilance de départ | 3 | L13 | tests/j4-entre-rivales.test.mjs | a faire | — | — | — | — | — |
| J4-35 | Œil | 3 | L11 | tests/j4-oeil.test.mjs | a faire | — | — | — | — | — |
| J4-36 | Blindage et Siège : règles et matière | 3 | L12 | tests/j4-organes-guerre.test.mjs | a faire | — | — | — | — | — |
| J4-37 | Vocations des actes III et IV | 3 | BT4 | à écrire par son lot (cahier du J4, J4-37) | a faire | — | — | — | — | — |
| J4-38 | Héritages | 3 | H4 | tests/j4-heritages.test.mjs | a faire | — | — | — | — | — |
| J4-39 | Allèles datés J4 | 3 | L15, L16, BT4 | tests/j4-alleles.test.mjs | a faire | — | — | — | — | — |
| J4-40 | Greffes 4 à 6 | 3 | L12, L16, L17, BT4 | tests/j4-greffes.test.mjs | a faire | — | — | — | — | — |
| J4-41 | Pioches, marques et ambitions des actes III et IV | 3 | L11, L15, BT4 | tests/j4-pioche.test.mjs | a faire | — | — | — | — | — |
| J4-42 | Verdict | 3 | L13, BT4 | tests/j4-verdict.test.mjs ; tools/arene.mjs --lieu grandbac | a faire | — | — | — | — | — |
| J4-43 | Ablation des actes III et IV | 3 | BT4 | tools/arene.mjs --ablation <notion> | a faire | — | — | — | — | — |
| J4-44 | Données des sept lieux et table des notions | 4 | L11 | tests/j4-lieux.test.mjs | a faire | — | — | — | — | — |
| J4-45 | Objectifs neufs | 4 | L11, L12, L13, L14, L15, L16, L17 | tests/j4-objectifs.test.mjs | a faire | — | — | — | — | — |
| J4-46 | Règles des lieux de cette partie | 4 | L13, L15, L16, L17 | tests/j4-regles-lieux.test.mjs | a faire | — | — | — | — | — |
| J4-47 | Le noir livré : le Scripté et sa parade gagnent les graines 1 à 10 | 4 | L11 | tools/verif-lieux-j4.mjs --lieu noir | a faire | — | — | — | — | — |
| J4-48 | Le Léviathan livré | 4 | L12 | à écrire par son lot (cahier du J4, J4-48) | a faire | — | — | — | — | — |
| J4-49 | Le grand bac livré : les quatre victoires | 4 | L13 | à écrire par son lot (cahier du J4, J4-49) | a faire | — | — | — | — | — |
| J4-50 | Le couvercle livré | 4 | L14 | à écrire par son lot (cahier du J4, J4-50) | a faire | — | — | — | — | — |
| J4-51 | Le siphon livré | 4 | L15 | à écrire par son lot (cahier du J4, J4-51) | a faire | — | — | — | — | — |
| J4-52 | La réserve livrée | 4 | L16 | à écrire par son lot (cahier du J4, J4-52) | a faire | — | — | — | — | — |
| J4-53 | Les murs livrés | 4 | L17 | à écrire par son lot (cahier du J4, J4-53) | a faire | — | — | — | — | — |
| J4-54 | Vérification, chroniques et contournements | 4 | L11, CI4, L12, L13, L14, L15, L16, L17 | à écrire par son lot (cahier du J4, J4-54) | a faire | — | — | — | — | — |
| J4-55 | Notion neuve servie avant 2:00 | 4 | BT4 | à écrire par son lot (cahier du J4, J4-55) | a faire | — | — | — | — | — |
| J4-56 | Le grand bac : types, aides et Front commun | 4 | L13, BT4 | à écrire par son lot (cahier du J4, J4-56) | a faire | — | — | — | — | — |
| J4-57 | Bandes de victoire des actes III et IV | 4 | BT4 | tools/arene.mjs --lieu <nom> | a faire | — | — | — | — | — |
| J4-58 | Densité de décisions | 4 | BT4 | tools/fourche.mjs | a faire | — | — | — | — | — |
| J4-59 | Automate à l'écran : chaque lieu joué par gestes | 5 | BT4 | tools/arene-ecran.mjs ; tools/verifier-ecran.mjs ; tools/arene-ecran.mjs --lieu <nom> | a faire | — | — | — | — | — |
| J4-60 | Campagne des actes III et IV | 4 | H4, L14, L17, V4, BT4 | tests/j4-campagne.test.mjs | a faire | — | — | — | — | — |
| J4-61 | Lecture des champs neufs et frontière | 5 | K4 | tests/frontiere.test.mjs | a faire | — | — | — | — | — |
| J4-62 | Grammaire U1 de chaque lieu | 5 | étape 5 de chaque tranche L11 à L17 | tests/chevauchements-u1.test.mjs | a faire | — | — | — | — | — |
| J4-63 | Lentilles Signaux, Traces complète et cône de l'Œil | 5 | L15 | à écrire par son lot (cahier du J4, J4-63) | a faire | — | — | — | — | — |
| J4-64 | Organes à l'écran | 5 | la tranche du lieu qui ouvre l'organe (L11 Œil ; L12 Blindage et Siège ; L13 Sporange, Glande et victoire ; | à écrire par son lot (cahier du J4, J4-64) | a faire | — | — | — | — | — |
| J4-65 | Annonces, ondes et refus des actes III et IV | 5 | L14 (jets), L15 (chasses, ondes, file, réflexes) | à écrire par son lot (cahier du J4, J4-65) | a faire | — | — | — | — | — |
| J4-66 | Éditeur de réflexe : touchers et table état × geste | 5 | L15 | tests/j4-controle.test.mjs | a faire | — | — | — | — | — |
| J4-67 | 1 000 touchers sur le Ganglion et le Sporange | 5 | L13, L15 | à écrire par son lot (cahier du J4, J4-67) | a faire | — | — | — | — | — |
| J4-68 | Carnet, textes et campagne des actes III et IV | 5 | V4 | à écrire par son lot (cahier du J4, J4-68) | a faire | — | — | — | — | — |
| J4-69 | Relecture neuve de chaque lieu | 5 | étape 6 de chaque tranche | à écrire par son lot (cahier du J4, J4-69) | a faire | — | — | — | — | — |
| J4-70 | Images à 7 000 cellules, K = 3, × 4 | 5 | BC4 | tools/banc/jalon4.mjs ; tools/cout-entrelace.mjs | a faire | — | — | — | — | — |
| J4-71 | Charge soutenue de 15 min au substitut et chargement | 5 | L15, BC4 | à écrire par son lot (cahier du J4, J4-71) | a faire | — | — | — | — | — |
| J4-72 | Pilotage du J4 | 5 | K4, F-1, CI4, F-2, F-3, F-4, F-5, Z4 | tools/verif-j4.mjs --taches ; tests/j4-plages.test.mjs | a faire | — | — | — | — | — |

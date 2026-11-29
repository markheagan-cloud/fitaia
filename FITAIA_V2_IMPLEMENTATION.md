# FITAIA 2.0 — suivi d'implémentation

Cahier des charges : « FITAIA 2.0 — Ultimate Fitness Ecosystem » (Mark, 29/11/2026). Ce fichier est tenu à jour à chaque lot.
Règle de lecture : **Fait** = codé + testé (tests automatiques et/ou navigateur). **Navigateur** = vérifié dans la version web seulement. **iPhone** = vérifié sur un vrai iPhone. Rien n'est marqué fait sur la seule présence d'un écran.

## Phase 0 — Audit (29/11/2026, base main 306bd7c)

Sauvegarde : branche `sauvegarde/avant-fitaia-2.0` (= main avant tout changement). Travail sur des branches `fitaia-2/*`, une PR par lot.
Point de départ vérifié : `tsc` sans erreur, 42 suites de tests OK.

### Inventaire
- **Navigation** : 5 onglets (Accueil, Défis, Scanner, Boutique, Mon perso) + 26 écrans empilés (communauté ×9, entraînement ×6, recettes/cuisine/frigo, révélation, vestiaire, selfie, corps, article…). La Communauté n'est pas un onglet (le travail « Communauté onglet principal » du 27/11 n'a jamais été fusionné).
- **Stores (zustand + AsyncStorage)** : `useGame` (journal repas, défis, poids, profil, avatar, coach), `useEco` (Fitcoins/points via dépôts Phase 2, idempotence, plafonds), `useTraining` (carnet salle), `useRecipes`, `community/store`, `useLook`/`useWishlist` (boutique), `useWatch` (Santé).
- **Backend** : Supabase gratuit en ligne (projet `fitaia`, eu-west-3) pour la Communauté (comptes anonymes, migrations 0001, 0003–0006 appliquées ; 0002 progression/économie **non appliquée** ; 0007 rythme à vérifier). Économie, entraînement, nutrition : **locaux** (téléphone).
- **Avatar** : en production = perso **2D caricature** généré depuis le selfie (service Modal, ~1 centime/perso), 3 bustes, tenues dessinées. Le moteur 3D (`human-engine`, GLB, morph targets, `hero3d/`) existe dans le dépôt mais n'est plus le rendu affiché depuis la décision de Mark du 25/10 (3D rejetée). → Les exigences « GLB / morph targets / rotation 360° / animations squelette » du module 09 ne s'appliquent pas au pipeline 2D ; elles demanderaient de relancer un moteur 3D (décision de Mark).
- **Caméra** : pompes, squats, gainage, caméra avant, MediaPipe Pose + Apple Vision en secours, voix + bip (builds 28–31). Pas encore vérifié par Mark sur iPhone.
- **Nutrition** : scanner photo (service MealVision), code-barres (Open Food Facts), recherche, saisie manuelle, correction/suppression, macros P/G/L. Pas d'eau, pas de fibres, pas de favoris/duplication, pas de calendrier de journal.
- **Recettes** : 28 recettes documentées, mode cuisine, frigo, allergènes, préférences.
- **Entraînement salle** : 68 exercices, 4 programmes de départ, séries (normale/échauffement/…), repos, records, 1RM Epley, stats, reprise d'une séance commencée. Pas d'instructions ni d'alternatives par exercice, pas de RPE/RIR, pas de création de routine de zéro (seulement depuis une séance), pas de superset.
- **Santé** : module natif HealthKit en lecture (pas, kcal actives, cœur, séances). Podomètre iPhone. Pas de sommeil.
- **Coach Fito** : moteur de règles local sur les vraies données (aucune IA payante).
- **Boutique / économie** : catalogue, éditions limitées, vestiaire, achats Apple (expo-iap, non consommables, aucune monnaie achetable), registre Fitcoins idempotent, gains plafonnés 60/jour.
- **Données de démo** : profils/forums démo de la Communauté (`demoSocial`, `demoForums`) marqués « démo », désactivés en mode serveur.

### Régressions potentielles à surveiller
- Changer les onglets (question posée à Mark) touche `GlassTabBar`, les liens `router.navigate('/(tabs)/…')` partout.
- `useGame` est un gros store persistant (`fitaia-v1`) : toute nouvelle donnée va dans un store séparé avec sa propre clé, pour ne jamais casser une migration existante.
- Ajouter une source de Fitcoins casse l'équilibre de l'économie (plafond 60/jour) : les missions n'en donnent pas tant que le module Progression (XP) n'est pas fait.

## Matrice des modules (état au 29/11/2026)

| Module | Existant | À améliorer | À créer | Statut |
|---|---|---|---|---|
| 01 Aujourd'hui | Accueil (perso, anneaux, calories, coach, montre) | — | Moments de la journée, eau, sommeil, récupération, missions, séance du jour, semaine, conseil, repos, ordre des modules | **Lot 1 fait (navigateur)** |
| 02 Nutrition | Scanner, code-barres, recherche, manuel | Correction des portions par aliment | Favoris, doublon, repas perso, fibres, calendrier, moyennes, export, hors ligne | **Lot 2b fait (navigateur)** |
| 03 Recettes | 28 recettes, cuisine, frigo | Portions, macros auto | Planificateur 7 jours, liste de courses, « Je la mange » | **Lot 2c fait (navigateur)** |
| 04 Musculation | Carnet complet de base | — | Démonstrations visuelles (assets licenciés à trouver), 150 exercices (106 aujourd'hui) | **Lot 2a fait (navigateur)** |
| 05 Caméra | Pompes, squats, gainage | Test iPhone | Fentes, jumping jacks, etc. (chaque exercice testé) | Lot 3 |
| 06 Programmes adaptatifs | 10 programmes types + éditeur + suggestions de charge | — | Générateur selon objectif/jours/matériel, cycles, semaine allégée | Lot 3 |
| 07 Cardio/GPS | — | — | Tout (Mark avait retiré le running club le 27/11 : à confirmer) | Lot 5 |
| 08 Santé/récup | Santé lecture, pas | — | Sommeil (fait au lot 1), ressenti (fait), mobilité, respiration | Lot 1 partiel, lot 5 |
| 09 Avatar | 2D caricature + tenues | — | Voir note avatar ci-dessus | Décision Mark |
| 10 Progression | Stats muscu, poids | — | Courbes 7/30/90/365 j, mensurations, photos privées, rapports | Lot 3 |
| 11 Communauté | Fil, FitMatch, messages, forums, serveur en ligne | Onglet principal | Abonnements, clubs, challenges, classements | Lot 4 |
| 12 Challenges | Défi du jour + bonus | — | Duels, challenges collectifs | Lot 4 |
| 13 Gamification | Points, Fitcoins, niveaux | Registre XP séparé | Missions récompensées, succès, saisons | Lot 3 |
| 14 Boutique | Complète | Aperçu sur son perso | Collections, historique | Lot 6 |
| 15 Coach | Règles locales | Contexte entraînement/sommeil | IA optionnelle (service payant = accord de Mark) | Lot 5 |
| 16 Éducation | Articles | — | Parcours, glossaire, quiz | Lot 5 |
| 17 Onboarding | Profil + perso | — | Niveau, matériel, préférences | Lot 3 |
| 18 Accessibilité | Clair/sombre, sons, vibrations | — | Export données, réglages | Lot 7 |
| 19 Notifications | Rappels | — | Plages silencieuses, regroupement | Lot 5 |

## Lot 1 — Accueil « Aujourd'hui » et fondations (branche `fitaia-2/lot-1-aujourdhui`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 01 | Moment de la journée (réveil, avant/après entraînement, avant repas, fin de journée, repos, reprise après absence) | Fait, navigateur | `src/coach/today.ts`, `src/home/TodayModules.tsx` | `tests/today.test.ts` (39) | État « reprise » vu en vrai sur un profil inactif depuis octobre |
| 01/02 | Hydratation : +150/+250/+500 ml, annuler, objectif auto (30 ml/kg) ou choisi | Fait, navigateur | `src/store/useDaily.ts` | today.test + Playwright | Ajouts gardés après rechargement |
| 08 | Sommeil : saisie heures ou durée, provenance affichée | Fait, navigateur | idem | idem | 23:40 → 06:55 = 7 h 15, gardé après rechargement |
| 08 | Sommeil lu dans Santé (iPhone/Watch), intervalles fusionnés, la saisie manuelle prime | Codé, **non vérifié iPhone** | `modules/fitaia-health`, `src/services/watch.ts`, `app.json` | Compilation iOS en CI | Demande d'accès « sommeil » une fois par lancement |
| 08 | Ressenti (énergie, fatigue, courbatures) → récupération **estimée**, « Indisponible » sans donnée | Fait, navigateur | idem | today.test | Mention « pas un avis médical » |
| 01/13 | Missions du jour (repas, eau, bouger, nuit/ressenti ; jour de repos sans effort) | Fait, navigateur | `src/coach/today.ts` | today.test | Sans récompense pour l'instant (économie plafonnée) |
| 01/06 | Séance du jour : rotation des programmes, allégée si récup basse, reprise d'une séance commencée | Fait, navigateur | `TodayModules.tsx` | today.test | Lance le vrai carnet |
| 01/10 | Semaine en cours : jours actifs, séances, repas, moyennes kcal/eau/sommeil (sur jours renseignés) | Fait, navigateur | idem | today.test | |
| 01 | Conseil du jour (non culpabilisant), jour de repos, ordre/masquage des modules | Fait, navigateur | `useDaily.ts` | today.test + Playwright | Ordre gardé après rechargement |
| DS | Composants Fit* : FitButton, FitBottomSheet, FitSegmentedControl, FitScale, FitField, FitEmptyState, FitSkeleton, FitSource + alias des existants | Fait | `src/ui/fit.tsx` | tsc, lint | Mêmes tokens V2 |

Dépendances externes : aucune nouvelle. Blocages : test iPhone (build TestFlight). Prochaine action : lot 2 (nutrition + entraînement).

## Lot 2a — Musculation (branche `fitaia-2/lot-2a-musculation`, empilée sur le lot 1)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 04 | Bibliothèque : 68 → **106 exercices** (fentes arrière, jumping jacks, mountain climbers, montées de genoux, squats sautés, dips sur banc… = aussi les mouvements caméra visés au module 05) | Fait | `src/training/exercises.ts` | `tests/training-guide.test.ts` | Objectif 150 non atteint : chaque ajout demande une fiche vérifiée, pas de remplissage |
| 04 | **Fiche technique** pour chaque exercice : niveau, mise en place, exécution, erreurs à éviter, mention prudente | Fait, navigateur | `src/training/guide.ts`, `src/training/GuideCard.tsx` | test : 106/106 fiches complètes | Démonstrations **visuelles** absentes (aucune image plutôt qu'une image fausse) |
| 04 | Recherche par muscle, **matériel** et **niveau** | Fait, navigateur | `app/entrainement/exercices.tsx` | Playwright | |
| 04/06 | **Alternatives** (même muscle, polyarticulaire ↔ polyarticulaire, autre matériel) et **remplacement pendant la séance** | Fait, navigateur | `guide.ts`, `useTraining.replaceExercise` | test (squat goblet → presse, hack squat, squat…) | |
| 04 | **Séries dégressives** (drop sets), **supersets** (pas de repos entre exercices liés), **RPE** facultatif (répétitions en réserve = 10 − RPE) | Fait, navigateur | `stats.ts`, `useTraining.ts`, `seance.tsx` | Playwright | |
| 04/06 | **Suggestion de progression** (double progression : +2,5 kg barre, +1 kg entier haltères, 10 % max ; pas de hausse après une série à l'échec ni sans historique) | Fait, navigateur | `stats.suggestNext` | 8 vérifications | Vu en vrai : 16 kg × 12 réussis → « essaie 18 kg » |
| 04 | **Créer un programme de zéro**, modifier, **dupliquer**, personnaliser un modèle FITAIA (copie) | Fait, navigateur | `app/entrainement/programme.tsx` | Playwright : gardé après rechargement | |
| 04 | Programmes types : Full body, Poussée/Tirage/Jambes, **Haut/Bas du corps, Force 5×5, Poids du corps, Express 20 min (supersets), Reprise en douceur** | Fait | `exercises.ts` | test | |
| 04 | **Calendrier des séances** (mois, jours marqués, ouvre le résumé) | Fait, navigateur | `src/training/calendar.tsx` | Playwright | |

Non fait dans ce lot (reste au module 04) : chronomètre d'exercice intégré aux séries « durée », partage d'une séance (lot Communauté), images de démonstration.

## Lot 2b — Nutrition, journal (branche `fitaia-2/lot-2b-nutrition`, empilée sur le lot 2a)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 02 | **Fibres** : lues sur Open Food Facts (`fiber_100g`), proportionnelles à la portion ; champ facultatif en saisie. Inconnues = absentes, jamais comptées 0 | Fait, navigateur | `src/services/food.ts`, `ManualMealSheet.tsx`, `content.ts` | 2 vérifications + Playwright | Le total du jour signale « partiel » si certains repas n'en ont pas |
| 02 | **Moments du repas** (petit-déj, déjeuner, collation, dîner) déduits de l'heure, modifiables | Fait, navigateur | `src/nutrition/journal.ts` | 6 vérifications | |
| 02 | **Journal de n'importe quel jour** (60 jours gardés), semaine en barres, totaux face aux objectifs, repas groupés par moment | Fait, navigateur | `app/nutrition/journal.tsx` | Playwright | Ouvert depuis le Scanner (« Tout le journal ») |
| 02 | **Repas oublié** noté après coup sur un jour passé : aucun crédit, aucun défi (pas de triche possible sur l'économie) | Fait, navigateur | `useGame.addMealOn` | Playwright : gardé après rechargement | |
| 02 | **Favoris**, **habitudes** (repas notés 2 fois ou plus), **refaire** un repas (passe par la validation normale) | Fait, navigateur | `src/store/useNutrition.ts` (clé `fitaia-nutrition`), `scanner.tsx` | 3 vérifications + Playwright | |
| 02 | **Moyennes** 7 / 30 jours sur les jours réellement notés (un jour vide ne compte pas comme 0) | Fait, navigateur | `journal.ts average` | 4 vérifications | |
| 02 | **Objectifs réglables** : calories, protéines, glucides, lipides, fibres ; contrôle de cohérence macros ↔ calories ; repères par défaut | Fait, navigateur | `GoalsSheet`, `goalsOf` | 4 vérifications + Playwright | L'accueil et le coach utilisent les objectifs réglés |
| 02 | **Export CSV** (« ; », Excel/Numbers FR) : partage iOS, téléchargement sur le web | Fait, navigateur | `toCsv` | 8 vérifications + fichier téléchargé lu | Partage iOS non testé sur iPhone |

Règles de sécurité appliquées : aucun message ne félicite de manger moins ; l'écart à l'objectif est donné en chiffres (« Il reste… », « … au-dessus de l'objectif ») ; les objectifs portent la mention « pas un avis médical ».
Non fait dans ce lot (lot 2c) : planificateur de repas 7 jours, liste de courses, macros des recettes dans le planificateur (module 03).

## Lot 2c — Semaine de repas et liste de courses (branche `fitaia-2/lot-2c-planificateur`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 03 | **Mes repas** : 7 jours × petit-déj / déjeuner / dîner, recette choisie à la main (liste classée selon goûts, allergies, régime, objectif) | Fait, navigateur | `app/planning.tsx`, `src/store/usePlanner.ts` (clé `fitaia-planning`) | Playwright | Ouvert depuis Recettes et le Scanner |
| 03 | **Remplir les cases vides** : jamais 2 fois la même recette dans la journée, ni la veille ou le lendemain, au plus 2 fois par semaine, aliments principaux différents midi/soir ; les choix à la main ne bougent jamais | Fait, navigateur | `src/kitchen/planner.ts autoPlan` | 9 vérifications | Déterministe ; allergies et régime respectés (test végétarien sans lait) |
| 03 | **Portions préparées** par repas (1 à 8) : les courses suivent, les calories du jour comptent 1 portion | Fait, navigateur | `planDayMacros` | 2 vérifications | Calories et protéines du jour affichées face à l'objectif |
| 03 | **« Je l'ai mangé »** sur les repas du jour : passe par la validation normale du Scanner, puis « Noté au journal » | Fait, navigateur | `planning.tsx` | Playwright : repas au journal | |
| 03 | **Liste de courses** : quantités additionnées, arrondies au-dessus, à la pièce (œufs, bananes, tortillas) ou en grammes, féculents en poids cru, rangée par rayon, « pour quelle recette », 3 ou 7 jours | Fait, navigateur | `shoppingList`, `app/courses.tsx` | 10 vérifications | Chaque aliment du catalogue a un rayon (testé) |
| 03 | Frigo pris en compte (« Déjà dans ton frigo »), articles libres en plus, cases à cocher gardées, **partage en texte** | Fait, navigateur | `shoppingText` | 2 vérifications + Playwright (gardé après rechargement) | Partage iOS non testé sur iPhone |

Non fait (module 03, plus tard) : import de recette depuis un lien ou une photo, collations dans le planning (proposées dans la liste mais pas de 4e case), prix estimés des courses (aucune source de prix fiable et gratuite).

## Lot 3a — Mes progrès et points des séances (branche `fitaia-2/lot-3-progression`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 13 | **Parcours FITAIA visible** : étape, Points FITAIA, PF de la semaine, prochains paliers et récompenses (le moteur existait mais aucun écran ne l'affichait) | Fait, navigateur | `app/progres.tsx` (réutilise `buildParcours`) | Playwright | |
| 13 | **Séance de salle terminée = +15 PF** (action `activity_logged`, 30 PF max par jour côté serveur), seulement si au moins 2 séries réelles et 5 minutes : pas de points pour une séance vide | Fait, navigateur | `src/progress/lab.ts`, `seance.tsx` | 6 vérifications + Playwright (35 min → +15 PF ; 3 min → rien) | Aucun Fitcoin ajouté : l'économie (60 par jour max) ne change pas |
| 10 | **Régularité 12 semaines** (repas, séance, défi), suite en cours et meilleure suite | Fait, navigateur | `activeDays`, `activityGrid`, `activeStreaks` | 8 vérifications | |
| 10 | **Ce mois-ci face au mois dernier à date égale** (jours actifs, séances, repas, défis) | Fait, navigateur | `monthCompare` | 4 vérifications | |
| 10 | **Poids 90 jours** : pesées + moyenne sur 7 jours, phrase neutre (« en baisse / en hausse / stable ») | Fait, navigateur | `weightSeries`, `weightLine` | 5 vérifications | |
| 10 | Séances 8 semaines, nutrition 7 jours face aux objectifs, sommeil et eau moyens | Fait, navigateur | `progres.tsx` | Playwright | Entrées : accueil (« Voir mes progrès ») et Mon perso |
| 01 | Conseil du jour : utilise l'objectif de protéines réglé (et non 140 g fixe) | Fait | `TodayModules.tsx` | tsc | |

Décisions laissées au lot économie (6) : faut-il donner des Fitcoins aux missions du jour (`daily_goal`, 10 Fitcoins, changerait le maximum de 60 à 70 par jour et le rythme de la boutique) ? Pour l'instant les missions ne donnent ni PF ni Fitcoins.
Non fait (lot 3b, demande l'iPhone) : nouveaux exercices caméra (fentes, squats sautés, jumping jacks…) dans le module natif de détection, éléments d'avatar 2D (badges, cadres) liés au Parcours.

## Lot 4a — Communauté en onglet principal, 5 onglets du cahier (branche `fitaia-2-0/lot-4a-onglets`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 00 | **Barre du bas = 5 entrées du cahier** : Aujourd'hui, Entraînement, Nutrition (bouton Scanner central), Communauté, Moi | Fait, navigateur | `app/(tabs)/_layout.tsx`, `GlassTabBar.tsx`, `Icons.tsx` (`PeopleIcon`) | Playwright : les 4 onglets + le bouton central répondent | Chemins inchangés (`/defis`, `/scanner`, `/perso`) : aucun lien existant ne casse |
| 11 | **Communauté = onglet** (décision du 27/11) : adhésion puis accueil dans l'onglet, sans bouton retour ; pied « Commencer / Rejoindre » posé au-dessus de la barre | Fait, navigateur | `app/communaute/index.tsx` → `app/(tabs)/communaute.tsx`, `Join.tsx` | Playwright : adhésion complète, forums ouverts puis retour à l'onglet, membre gardé après rechargement | Garde mineurs inchangée (chemin `/communaute`) |
| 14 | **Boutique sans onglet** : accessible depuis « Moi » (bouton Boutique) ; l'onglet Moi reste allumé dans la boutique | Fait, navigateur | `perso.tsx`, `GlassTabBar.tsx` (`HIDDEN`) | Playwright | |
| 00 | Titres d'écran : « Entraînement · Défis caméra et séances », « Nutrition · Scanner, journal et repas », « Moi » | Fait | `src/data/content.ts` | tsc, 47 suites | |

Décision de Mark attendue (carte posée le 29/11) : garder ce rangement ou revenir aux onglets d'avant. Le changement est réversible (un seul PR).
Suite (lot 4b) : ligue de la semaine et fil en direct dans l'onglet Communauté (travail du 27/11 jamais fusionné, à refaire sur la base actuelle).

## Lot 4b — Ligue de la semaine (branche `fitaia-2-0/lot-4b-ligue`, posée sur le lot 4a)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 11 | **Ligue de la semaine** dans l'onglet Communauté : 5 premiers + ma place, écart avec la place au-dessus en actions concrètes, fin dimanche minuit (Paris), écran « Tout voir » | Fait, navigateur (mode démonstration) | `src/community/services/league.ts`, `LeagueCard.tsx`, `hooks/useLeague.ts`, `app/communaute/classement.tsx` | 22 vérifications + Playwright (séance de 35 min → « Toi 15 PF » dans la ligue) | Profils de démo signalés « Simulé » et « Profil de démonstration » ; ma ligne = mes vrais PF |
| 11 | **Serveur** : PF de la semaine calculés à partir du point de départ du lundi, non modifiable par le téléphone, bornés à 3000, mêmes masquages que la carte publique (blocage, profil caché) | Fait, testé sur PostgreSQL 16 local | `supabase/migrations/0008_ligue_semaine.sql` | 14 vérifications SQL + les 5 suites existantes OK | **Non déployé** sur le projet Supabase en ligne ; sans lui la ligue est masquée en mode serveur (rien d'inventé) |

Règles : on classe des actions (PF), jamais des kilos ; personne ne descend de division ni ne perd quoi que ce soit.
Non fait : fil en direct des exploits (« Nassim vient de finir 20 pompes ») et réactions en temps réel, pastille non lus sur l'onglet.
## Lot 5a — Générateur de programme (branche `fitaia-2-0/lot-5a-generateur`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 06 | **Générer mon programme** : objectif (muscle, force, forme, perte), 2 à 5 séances, 30/45/60 min, matériel (salle, haltères, sans matériel), niveau → une semaine type, à relire puis enregistrer dans les programmes | Fait, navigateur | `src/training/generator.ts`, `app/entrainement/generer.tsx`, entrée dans Entraînement | 21 vérifications (les 432 combinaisons respectent matériel, niveau, sans doublon, 3 à 7 exercices) + Playwright (4 programmes enregistrés, gardés après rechargement) | |
| 06 | Répartition : full body (2 j, 3 j débutant), poussée/tirage/jambes (3 j), haut/bas ×2 (4 j), PPL + haut/bas (5 j) ; mouvements de base d'abord, variété entre séances du même type ; en force les gros mouvements restent les mêmes | Fait | `generator.ts` | idem | |
| 06 | Doses : force 5×5 puis 3×8, muscle 4×8 puis 3×12, forme 3×10–12, perte 3×12–15 avec supersets ; séance ajustée à la durée choisie (exercices retirés ou séries ajoutées, durée estimée affichée) | Fait | `fitToTime`, `estimateMinutes` | durée estimée à ±15 min de la durée choisie | Perte 60 min plafonne vers 45 min (pas de remplissage artificiel) |

Mentions : « repères généraux, pas un avis médical » ; perte de poids : rappel que l'alimentation et la régularité comptent le plus, sans injonction.
Non fait (module 06) : cycles et semaine allégée automatiques, adaptation du programme selon les séances réellement faites.
## Lot 5b — Bilan de la semaine (branche `fitaia-2-0/lot-5b-bilan`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 10/15 | **Bilan de la semaine** (depuis Mes progrès) : jours actifs, séances (minutes), repas notés, défis, comparés à la semaine d'avant à date égale ; navigation sur 12 semaines | Fait, navigateur | `src/progress/report.ts`, `app/bilan.tsx` | 18 vérifications + Playwright (2 séances réelles → « 2 séances, 2 de plus que la semaine d'avant ») | |
| 10/15 | Nutrition moyenne sur les jours notés (% des repères), poids moyen face à la semaine d'avant (phrase neutre), sommeil et eau (moyenne seulement à partir de 2 jours) | Fait | idem | idem | « Pas assez de données » plutôt qu'un chiffre faux |
| 15 | **Point fort** et **au plus 2 pistes** concrètes (journal, protéines, séance courte, sommeil, eau), règles locales | Fait | `weeklyReport` | idem | Aucune injonction à maigrir |
| 10 | **Partager** le bilan en texte : actions seulement, jamais le poids | Fait, navigateur (copie) | `reportText` | 1 vérification | Partage iOS non testé sur iPhone |

## Lot 5c — Rappels (branche `fitaia-2-0/lot-5c-rappels`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 19 | **Écran Rappels** (depuis Moi) : tout couper, défi du jour, rappel du soir, **bilan du dimanche**, heures réglables par 15 min, résumé exact « Ce que tu recevras » | Fait, navigateur | `app/rappels.tsx`, `src/store/useReminders.ts` (clé `fitaia-rappels`) | Playwright : réglages gardés après rechargement | Programmation réelle seulement sur iPhone (non testée) |
| 19 | **Plage silencieuse** (22 h → 8 h par défaut) : un rappel qui y tombe est décalé à la fin, jamais perdu ; **regroupement** : deux rappels à moins d'une heure n'en font qu'un ; 3 par jour au maximum | Fait | `src/services/reminderPlan.ts` | 16 vérifications | |
| 19 | Appui sur un rappel : ouvre le défi, l'accueil ou le bilan ; au lancement, rappels remis à jour sans redemander l'autorisation ; seuls les rappels FITAIA sont remplacés (le minuteur du mode cuisine n'est plus effacé, ce qui arrivait avant) | Codé, **non vérifié iPhone** | `src/services/reminders.ts`, `app/_layout.tsx` | tsc | Anciens rappels (versions précédentes) reconnus et remplacés |

## Lot 5d — Apprendre (branche `fitaia-2-0/lot-5d-apprendre`)

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 16 | **12 leçons de 2 à 3 minutes** en 4 thèmes (Bouger, Musculation, Nutrition, Récupération), chacune avec un point « À retenir » et **sa source citée** (OMS 2020, ANSES, Santé publique France / Manger Bouger, HAS, NSF, ACSM) ; avertissement « pas un avis médical » | Fait, navigateur | `src/learn/lessons.ts`, `app/apprendre/index.tsx`, `app/apprendre/[id].tsx` | 25 vérifications (`tests/learn.test.ts`) : sources, réponses valides, pas d'injonction à maigrir | Contenu rédigé à partir des repères publics, à relire par Mark |
| 16 | **Mini-quiz** corrigé tout de suite avec l'explication, score, « Refaire le quiz » ; « J'ai lu » mène à la leçon suivante ; avancement par thème | Fait, navigateur | `src/store/useLearn.ts` (clé `fitaia-apprendre`) | Playwright : 1/2 au quiz, leçon lue gardée après rechargement | Aucun point ni récompense attaché (économie inchangée, lot 6) |
| 16 | **Glossaire cherchable** (24 mots, recherche sans accents) | Fait | `src/learn/lessons.ts` | « serie » trouve Série en premier | |
| — | Entrée « Apprendre » dans Moi | Fait | `app/(tabs)/perso.tsx` | capture 01 | Non testé sur iPhone |

## Lot 6a — Récompense des missions du jour (branche `fitaia-2-0/lot-6a-missions`)

Décision de Mark (carte du 29/11/2026, 15:54 UTC) : « Oui : +20 points et +10 Fitcoins ».

| Module | Fonctionnalité | Statut | Fichiers | Tests | Résultat |
|---|---|---|---|---|---|
| 13 | Toutes les missions du jour faites : action `daily_goal_completed` (+20 PF, une fois par jour, déjà dans le moteur et le SQL 0002) qui débloque la récompense `daily_goal` (+10 Fitcoins, clé par jour) | Fait, navigateur | `src/home/TodayModules.tsx` (déclenchement), `src/store/useGame.ts` (`completeMissions`), `src/store/useDaily.ts` (`missionsRewardDay`), `src/coach/today.ts` (`allMissionsDone`) | today.test (+4), fitcoins.test (une fois par jour, déjà couvert) | Playwright : 425 → 435 Fitcoins, message « Missions du jour terminées · +20 PF, +10 Fitcoins », pas rejoué après rechargement |
| 13 | Gains quotidiens affichés : maximum 70 Fitcoins par jour (défi 50, repas 10, missions 10), phrase de règle mise à jour ; la carte Missions annonce la récompense | Fait | `src/economy/dailyEarnings.ts` | daily-earnings.test mis à jour | Non testé sur iPhone |

## Lot 7a — Stabilisation, premier passage (branche `fitaia-2-0/lot-7-stabilisation`)

Passage automatique des 39 écrans (export web, Playwright 390×844) : erreurs de page, écrans vides, zones tactiles trop petites.

| Constat | Cause | Correction | Vérification |
|---|---|---|---|
| Le **running club** était encore visible (onglet Communauté, écran Forums) alors que Mark l'a retiré le 27/11/2026 | Il venait du travail forums du 26/11, jamais masqué | Drapeau `RUNNING_CLUB_ENABLED = false` (`src/community/models/forums.ts`) : section, carte et choix de ville masqués ; le modèle reste pour le retour prévu | forums.test (+1) ; page rendue sans « running club » |
| **FitMatch, Confidentialité, Coup de pouce** : écran entièrement vide, sans bouton retour, pour une personne pas (ou plus) membre | `if (!me) return null` | Redirection vers l'onglet Communauté (qui propose de rejoindre) | Crawl : ces adresses mènent à /communaute |
| « Personnaliser » (programmes) et « modifier » l'objectif d'eau : zone tactile de 16 px de haut | Texte seul | `hitSlop` de 14 px | Non mesurable dans le navigateur, à vérifier au doigt sur iPhone |
| Aucune erreur JavaScript sur les 39 écrans, y compris identifiants inconnus (leçon, recette, résumé de séance, article) | — | — | Crawl |

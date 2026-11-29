/**
 * Fiches techniques des exercices : niveau, mise en place, exécution, erreurs fréquentes. Textes écrits à partir des
 * consignes d'entraînement courantes (repères de coachs et fédérations), volontairement prudents : ce sont des repères,
 * pas une garantie contre les blessures. Chaque exercice du catalogue a sa fiche (vérifié par tests/training-guide.test.ts).
 * Alternatives : calculées (même muscle principal, autre matériel ou autre variante), jamais une image hors sujet.
 */
import { EXERCISES, exerciseById, type Equipment, type Exercise } from './exercises';

export type Level = 1 | 2 | 3;
export const LEVEL_LABEL: Record<Level, string> = { 1: 'Débutant', 2: 'Intermédiaire', 3: 'Avancé' };

export type Guide = { level: Level; setup: string; steps: string[]; mistakes: string[] };

const G = (level: Level, setup: string, steps: string[], mistakes: string[]): Guide => ({ level, setup, steps, mistakes });

export const GUIDES: Record<string, Guide> = {
  // Pectoraux
  'dc-barre': G(2, 'Allongé sur le banc, yeux sous la barre, pieds à plat, omoplates serrées. Prise un peu plus large que les épaules.', ['Descends la barre sous contrôle jusqu’au bas des pectoraux, coudes à environ 45° du buste.', 'Pousse la barre vers le haut et légèrement vers l’arrière jusqu’aux bras tendus.'], ['Faire rebondir la barre sur la poitrine.', 'Décoller les fesses du banc.']),
  'dc-halteres': G(1, 'Allongé, un haltère dans chaque main au niveau de la poitrine, omoplates serrées, pieds au sol.', ['Pousse les haltères vers le haut en les rapprochant légèrement.', 'Redescends lentement jusqu’à sentir l’étirement des pectoraux.'], ['Descendre trop bas avec des charges lourdes.', 'Laisser les poignets se casser vers l’arrière.']),
  'di-barre': G(2, 'Banc incliné à 30–45°, prise un peu plus large que les épaules, omoplates serrées.', ['Descends la barre vers le haut des pectoraux.', 'Pousse jusqu’aux bras tendus au-dessus des épaules.'], ['Banc trop incliné : les épaules prennent le relais.', 'Cambrer fortement le bas du dos.']),
  'di-halteres': G(1, 'Banc incliné à 30–45°, haltères au niveau du haut de la poitrine.', ['Pousse vers le haut en gardant les coudes sous les poignets.', 'Redescends lentement jusqu’à l’étirement.'], ['Écarter les coudes à 90° du buste.', 'Taper les haltères en haut.']),
  'dc-machine': G(1, 'Règle le siège pour que les poignées soient à hauteur du milieu de la poitrine. Dos collé au dossier.', ['Pousse les poignées jusqu’aux bras presque tendus.', 'Reviens lentement sans laisser la charge toucher la pile.'], ['Décoller le dos du dossier.', 'Verrouiller brutalement les coudes.']),
  'ecarte-halteres': G(2, 'Allongé, haltères au-dessus de la poitrine, paumes face à face, coudes légèrement fléchis.', ['Ouvre les bras en arc de cercle jusqu’à sentir l’étirement des pectoraux.', 'Ramène les haltères en arc, comme pour serrer un gros arbre.'], ['Tendre complètement les bras.', 'Descendre plus bas que la ligne des épaules.']),
  'pec-deck': G(1, 'Règle le siège : poignées à hauteur de poitrine, dos collé, coudes légèrement fléchis.', ['Rapproche les poignées devant toi en serrant les pectoraux.', 'Reviens lentement jusqu’à l’étirement, sans dépasser la ligne des épaules.'], ['Pousser avec les mains au lieu de serrer avec la poitrine.', 'Laisser les épaules avancer.']),
  'ecarte-poulie': G(2, 'Poulies hautes, une poignée dans chaque main, un pied en avant, buste légèrement penché.', ['Ramène les mains devant le bas de la poitrine en arc de cercle.', 'Reviens lentement en gardant les coudes légèrement fléchis.'], ['Plier et tendre les coudes à chaque répétition.', 'Se laisser tirer vers l’arrière par la charge.']),
  pompes: G(1, 'Mains au sol un peu plus larges que les épaules, corps aligné de la tête aux talons, abdos et fessiers serrés.', ['Descends la poitrine près du sol, coudes à environ 45° du corps.', 'Pousse le sol jusqu’aux bras tendus en gardant le corps gainé.'], ['Laisser les hanches s’affaisser.', 'Ne descendre qu’à moitié.']),
  dips: G(2, 'En appui sur les barres parallèles, bras tendus, épaules basses, jambes croisées ou fléchies.', ['Descends en fléchissant les coudes jusqu’à environ 90°.', 'Pousse pour revenir bras tendus.'], ['Descendre trop bas si les épaules tirent.', 'Hausser les épaules vers les oreilles.']),
  'pompes-inclinees': G(1, 'Mains posées sur un banc ou une table stable, corps gainé et aligné.', ['Descends la poitrine vers le bord du support.', 'Pousse jusqu’aux bras tendus. Plus le support est bas, plus c’est difficile.'], ['Support qui glisse ou bascule.', 'Hanches en arrière, corps cassé en deux.']),
  'pompes-diamant': G(2, 'Mains rapprochées sous la poitrine, pouces et index formant un losange, corps gainé.', ['Descends en gardant les coudes près du corps.', 'Pousse jusqu’aux bras tendus.'], ['Écarter les coudes sur les côtés.', 'Forcer si les poignets font mal : rapproche simplement les mains sans les coller.']),
  'dc-smith': G(1, 'Banc centré sous la barre guidée, barre au-dessus du bas des pectoraux, omoplates serrées.', ['Déverrouille, descends la barre vers le bas des pectoraux.', 'Pousse jusqu’aux bras tendus, puis reverrouille en fin de série.'], ['Banc mal placé : la barre arrive au cou ou au ventre.', 'Oublier de régler les butées de sécurité.']),
  'dd-halteres': G(2, 'Banc décliné, pieds calés, haltères au niveau du bas de la poitrine.', ['Pousse les haltères au-dessus de la poitrine.', 'Redescends lentement.'], ['Se relever trop vite du banc décliné (vertiges).', 'Charge trop lourde sans pareur.']),
  // Dos
  tractions: G(3, 'Suspendu à la barre, prise en pronation un peu plus large que les épaules, épaules engagées vers le bas.', ['Tire la poitrine vers la barre en rapprochant les coudes des côtes.', 'Redescends jusqu’aux bras tendus sous contrôle.'], ['Se balancer pour monter.', 'Ne pas redescendre bras tendus.']),
  'tirage-vertical': G(1, 'Assis, cuisses bloquées sous les boudins, prise un peu plus large que les épaules.', ['Tire la barre vers le haut de la poitrine en abaissant les épaules.', 'Remonte lentement jusqu’aux bras tendus.'], ['Tirer derrière la nuque.', 'Se pencher fortement en arrière pour tricher.']),
  'tirage-horizontal': G(1, 'Assis, pieds sur les cale-pieds, genoux légèrement fléchis, dos droit.', ['Tire la poignée vers le nombril en serrant les omoplates.', 'Reviens bras tendus sans arrondir le dos.'], ['Basculer le buste d’avant en arrière.', 'Hausser les épaules.']),
  'rowing-barre': G(2, 'Debout, genoux fléchis, buste penché à environ 45°, dos plat, barre bras tendus.', ['Tire la barre vers le bas du ventre en serrant les omoplates.', 'Redescends sous contrôle.'], ['Arrondir le bas du dos.', 'Se redresser à chaque répétition.']),
  'rowing-haltere': G(1, 'Une main et un genou sur le banc, dos plat, haltère pendant sous l’épaule.', ['Tire l’haltère vers la hanche, coude près du corps.', 'Redescends bras tendu.'], ['Tourner le buste pour monter la charge.', 'Tirer avec le biceps plutôt qu’avec le dos.']),
  'rowing-machine': G(1, 'Poitrine contre l’appui, poignées à bout de bras.', ['Tire les poignées vers toi en serrant les omoplates.', 'Reviens lentement.'], ['Décoller la poitrine de l’appui.', 'Mouvement trop court.']),
  'souleve-terre': G(3, 'Pieds largeur de hanches, barre au-dessus du milieu du pied, mains juste à l’extérieur des jambes, dos plat, poitrine sortie.', ['Pousse le sol avec les jambes en gardant la barre collée aux jambes.', 'Termine debout, hanches en avant, sans te cambrer.', 'Redescends en reculant d’abord les hanches.'], ['Arrondir le dos.', 'Éloigner la barre des jambes.']),
  'pull-over-poulie': G(2, 'Face à la poulie haute, barre droite ou corde, bras presque tendus, buste légèrement penché.', ['Ramène la barre vers les cuisses en arc de cercle, bras quasi tendus.', 'Remonte lentement jusqu’à l’étirement du dos.'], ['Plier les coudes : ça devient un exercice de triceps.', 'Creuser le dos.']),
  lombaires: G(1, 'Sur le banc à lombaires, hanches calées sur le boudin, mains croisées sur la poitrine.', ['Descends le buste en gardant le dos neutre.', 'Remonte jusqu’à l’alignement jambes-buste, pas au-delà.'], ['Se cambrer en haut du mouvement.', 'Aller vite et à-coups.']),
  'tractions-assistees': G(1, 'Genoux ou pieds sur la plateforme, poids d’assistance choisi : plus il est lourd, plus c’est facile.', ['Tire la poitrine vers la barre, épaules basses.', 'Redescends jusqu’aux bras tendus.'], ['Choisir une assistance trop forte qui fait tout le travail.', 'Mouvement incomplet.']),
  'tractions-supination': G(3, 'Suspendu, paumes tournées vers toi, mains largeur d’épaules.', ['Tire jusqu’à passer le menton au-dessus de la barre.', 'Redescends bras tendus sous contrôle.'], ['Se balancer.', 'Lâcher la descente.']),
  'rowing-t': G(2, 'À cheval sur la barre (ou machine T-bar), genoux fléchis, buste penché, dos plat.', ['Tire la charge vers le bas de la poitrine.', 'Redescends bras tendus.'], ['Arrondir le dos.', 'Utiliser l’élan des jambes.']),
  'rowing-inverse': G(1, 'Sous une barre basse (ou des anneaux), mains largeur d’épaules, corps gainé, talons au sol.', ['Tire la poitrine vers la barre en serrant les omoplates.', 'Redescends bras tendus. Pieds plus loin = plus difficile.'], ['Laisser les hanches tomber.', 'Tendre le cou vers la barre.']),
  // Épaules
  'dm-barre': G(2, 'Debout, barre sur le haut de la poitrine, prise un peu plus large que les épaules, fessiers et abdos serrés.', ['Pousse la barre au-dessus de la tête en passant la tête légèrement en arrière.', 'Termine bras tendus, barre au-dessus du milieu du pied, puis redescends.'], ['Se cambrer fortement.', 'Pousser la barre loin devant.']),
  'dm-halteres': G(1, 'Assis sur un banc à dossier droit, haltères à hauteur d’épaules.', ['Pousse les haltères au-dessus de la tête.', 'Redescends jusqu’à hauteur d’oreilles.'], ['Décoller le dos du dossier.', 'Taper les haltères en haut.']),
  'dm-machine': G(1, 'Règle le siège : poignées à hauteur d’épaules, dos collé.', ['Pousse jusqu’aux bras presque tendus.', 'Redescends lentement.'], ['Siège trop bas.', 'Verrouiller brutalement les coudes.']),
  'elevations-laterales': G(1, 'Debout, un haltère dans chaque main le long du corps, coudes légèrement fléchis.', ['Monte les bras sur les côtés jusqu’à hauteur d’épaules.', 'Redescends lentement.'], ['Monter plus haut que les épaules en haussant les trapèzes.', 'Prendre de l’élan avec le buste.']),
  'elevations-laterales-poulie': G(2, 'Poulie basse, poignée dans la main opposée à la machine, corps de profil.', ['Monte le bras sur le côté jusqu’à hauteur d’épaule.', 'Redescends lentement en gardant la tension.'], ['Se pencher pour aider.', 'Charge trop lourde.']),
  oiseau: G(1, 'Buste penché vers l’avant, dos plat, haltères pendants, coudes légèrement fléchis.', ['Ouvre les bras sur les côtés en serrant l’arrière des épaules.', 'Redescends lentement.'], ['Se redresser pendant le mouvement.', 'Tirer avec le dos au lieu de l’arrière d’épaule.']),
  'face-pull': G(1, 'Poulie à hauteur de visage, corde, prise paumes vers le bas.', ['Tire la corde vers le visage en écartant les mains, coudes hauts.', 'Reviens lentement.'], ['Coudes trop bas.', 'Se pencher en arrière.']),
  shrugs: G(1, 'Debout, haltères le long du corps, bras tendus.', ['Monte les épaules vers les oreilles.', 'Tiens une seconde et redescends.'], ['Rouler les épaules.', 'Plier les coudes.']),
  arnold: G(2, 'Assis, haltères devant les épaules, paumes vers toi.', ['Pousse en tournant les paumes vers l’avant jusqu’aux bras tendus.', 'Redescends en refaisant la rotation inverse.'], ['Aller trop vite dans la rotation.', 'Se cambrer.']),
  'elevations-frontales': G(1, 'Debout, haltères devant les cuisses, coudes légèrement fléchis.', ['Monte un bras ou les deux devant toi jusqu’à hauteur d’épaules.', 'Redescends lentement.'], ['Balancer le buste.', 'Monter au-dessus de la tête.']),
  'oiseau-machine': G(1, 'Face au dossier du pec deck, poignées à hauteur d’épaules.', ['Ouvre les bras vers l’arrière en serrant l’arrière des épaules.', 'Reviens lentement.'], ['Hausser les épaules.', 'Charge trop lourde qui fait tirer le dos.']),
  'pompes-piquees': G(2, 'En appui mains et pieds, hanches hautes : le corps forme un V inversé.', ['Fléchis les coudes pour approcher le haut de la tête du sol devant les mains.', 'Pousse pour revenir bras tendus.'], ['Hanches qui descendent : ça redevient une pompe.', 'Laisser la tête toucher brutalement le sol.']),
  // Bras
  'curl-barre': G(1, 'Debout, barre en supination, mains largeur d’épaules, coudes près du corps.', ['Monte la barre en fléchissant les coudes.', 'Redescends jusqu’aux bras tendus.'], ['Balancer le buste.', 'Avancer les coudes.']),
  'curl-halteres': G(1, 'Debout ou assis, haltères le long du corps.', ['Monte les haltères en tournant les paumes vers le haut.', 'Redescends lentement bras tendus.'], ['Prendre de l’élan.', 'Ne pas redescendre complètement.']),
  'curl-marteau': G(1, 'Haltères le long du corps, paumes face à face.', ['Monte les haltères sans tourner les poignets.', 'Redescends lentement.'], ['Coudes qui partent vers l’avant.', 'Balancer.']),
  'curl-pupitre': G(1, 'Assis, bras posés sur le pupitre, aisselles calées en haut.', ['Monte la barre ou la poignée en fléchissant les coudes.', 'Redescends presque jusqu’aux bras tendus.'], ['Décoller les bras du pupitre.', 'Laisser tomber la charge en bas.']),
  'curl-poulie': G(1, 'Face à la poulie basse, barre ou corde, coudes près du corps.', ['Monte en fléchissant les coudes.', 'Redescends lentement.'], ['Reculer les hanches pour tricher.', 'Coudes qui avancent.']),
  'triceps-poulie': G(1, 'Face à la poulie haute, barre ou corde, coudes collés au corps.', ['Pousse vers le bas jusqu’aux bras tendus.', 'Remonte jusqu’à 90° sans décoller les coudes.'], ['Coudes qui bougent.', 'Se pencher sur la charge.']),
  'barre-front': G(2, 'Allongé, barre (droite ou EZ) bras tendus au-dessus du front.', ['Fléchis les coudes pour descendre la barre vers le front ou derrière la tête.', 'Tends les bras en gardant les coudes fixes.'], ['Écarter les coudes.', 'Charge trop lourde sans contrôle.']),
  'extension-nuque': G(1, 'Assis ou debout, un haltère tenu à deux mains au-dessus de la tête.', ['Descends l’haltère derrière la tête en fléchissant les coudes.', 'Remonte bras tendus.'], ['Coudes très écartés.', 'Se cambrer.']),
  'dc-serre': G(2, 'Allongé, prise largeur d’épaules ou un peu moins, coudes près du corps.', ['Descends la barre vers le bas des pectoraux.', 'Pousse jusqu’aux bras tendus.'], ['Mains trop rapprochées (poignets).', 'Coudes qui s’écartent.']),
  'curl-poignets': G(1, 'Assis, avant-bras posés sur les cuisses, poignets dans le vide, haltères en main.', ['Monte les haltères en fléchissant les poignets.', 'Redescends lentement.'], ['Bouger les avant-bras.', 'Charge trop lourde.']),
  'curl-incline': G(2, 'Banc incliné à environ 60°, bras pendants derrière le buste.', ['Monte les haltères sans avancer les coudes.', 'Redescends jusqu’aux bras tendus.'], ['Coudes qui avancent.', 'Décoller les épaules du banc.']),
  'curl-concentration': G(1, 'Assis, coude calé contre l’intérieur de la cuisse, haltère bras tendu.', ['Monte l’haltère vers l’épaule.', 'Redescends lentement.'], ['Utiliser l’épaule.', 'Décoller le coude de la cuisse.']),
  'curl-inverse': G(1, 'Debout, barre en pronation (paumes vers le bas), mains largeur d’épaules.', ['Monte la barre en fléchissant les coudes.', 'Redescends lentement.'], ['Poignets qui se cassent.', 'Charge trop lourde.']),
  'kickback-triceps': G(1, 'Buste penché, dos plat, bras collé au corps, coude à 90°.', ['Tends l’avant-bras vers l’arrière.', 'Reviens à 90° sans bouger le bras.'], ['Balancer l’haltère.', 'Laisser le coude descendre.']),
  'dips-banc': G(1, 'Mains sur le bord d’un banc derrière toi, jambes devant (fléchies pour plus facile).', ['Descends en fléchissant les coudes jusqu’à environ 90°.', 'Pousse pour remonter.'], ['Descendre trop bas (épaules).', 'Écarter les coudes.']),
  'marche-fermier': G(1, 'Un haltère lourd dans chaque main, debout, épaules basses, abdos serrés.', ['Marche à petits pas sur la distance ou la durée choisie.', 'Pose les haltères en pliant les jambes, dos droit.'], ['Se pencher sur un côté.', 'Hausser les épaules.']),
  // Jambes
  squat: G(2, 'Barre sur le haut du dos, pieds largeur d’épaules, pointes légèrement ouvertes, dos neutre.', ['Descends en poussant les hanches en arrière et les genoux dans l’axe des pieds.', 'Remonte en poussant le sol, poitrine haute.'], ['Genoux qui rentrent vers l’intérieur.', 'Talons qui décollent.']),
  'squat-goblet': G(1, 'Un haltère ou kettlebell tenu contre la poitrine, pieds largeur d’épaules.', ['Descends entre les talons, buste droit, coudes entre les genoux.', 'Remonte en poussant le sol.'], ['Arrondir le dos.', 'Genoux qui rentrent.']),
  'squat-pdc': G(1, 'Debout, pieds largeur d’épaules, bras devant pour l’équilibre.', ['Descends comme pour t’asseoir, au moins cuisses parallèles si possible.', 'Remonte en poussant le sol.'], ['Talons qui décollent.', 'Dos qui s’arrondit.']),
  presse: G(1, 'Dos et fesses collés au dossier, pieds largeur de hanches au milieu de la plateforme.', ['Déverrouille et fléchis les genoux vers la poitrine.', 'Pousse sans verrouiller les genoux en haut.'], ['Fesses qui décollent en bas.', 'Verrouiller les genoux.']),
  'hack-squat': G(2, 'Dos contre le dossier, épaules sous les appuis, pieds au milieu de la plateforme.', ['Descends en fléchissant les genoux.', 'Remonte en poussant la plateforme.'], ['Genoux qui rentrent.', 'Descente incontrôlée.']),
  fentes: G(1, 'Debout, un haltère dans chaque main.', ['Fais un grand pas en avant et descends jusqu’à ce que le genou arrière frôle le sol.', 'Pousse sur le pied avant pour revenir.'], ['Genou avant qui rentre.', 'Pas trop court.']),
  'squat-bulgare': G(2, 'Pied arrière posé sur un banc, pied avant loin devant, haltères en main.', ['Descends à la verticale jusqu’à cuisse avant parallèle au sol.', 'Remonte en poussant sur le pied avant.'], ['Pied avant trop proche du banc.', 'Perdre l’équilibre : commence sans charge.']),
  'leg-extension': G(1, 'Dos calé, genoux alignés avec l’axe de la machine, boudin sur le bas des tibias.', ['Tends les jambes.', 'Redescends lentement.'], ['Lancer la charge.', 'Décoller les fesses.']),
  'leg-curl-assis': G(1, 'Assis, genoux dans l’axe de la machine, boudin au-dessus des talons.', ['Ramène les talons sous le siège.', 'Reviens lentement.'], ['Remonter trop vite.', 'Décoller les cuisses.']),
  'leg-curl-allonge': G(1, 'Allongé sur le ventre, genoux juste après le bord du banc.', ['Ramène les talons vers les fesses.', 'Redescends lentement.'], ['Décoller les hanches.', 'Mouvement incomplet.']),
  'sdt-roumain': G(2, 'Debout, barre en main devant les cuisses, genoux légèrement fléchis.', ['Recule les hanches en descendant la barre le long des jambes, dos plat.', 'Remonte en poussant les hanches en avant quand l’arrière des cuisses est bien étiré.'], ['Arrondir le dos.', 'Plier les genoux comme un squat.']),
  'hip-thrust': G(2, 'Haut du dos sur un banc, barre (avec protection) sur les hanches, pieds à plat.', ['Monte les hanches jusqu’à l’alignement épaules-genoux, fessiers serrés.', 'Redescends sous contrôle.'], ['Se cambrer en haut.', 'Pieds trop loin.']),
  abducteurs: G(1, 'Assis, dos collé, coussinets contre l’extérieur des genoux.', ['Écarte les jambes.', 'Reviens lentement.'], ['Lâcher la charge.', 'Se pencher en avant.']),
  adducteurs: G(1, 'Assis, coussinets contre l’intérieur des genoux.', ['Rapproche les jambes.', 'Reviens lentement.'], ['Écartement de départ trop grand.', 'Mouvement brusque.']),
  'kickback-poulie': G(1, 'Sangle à la cheville, face à la poulie basse, mains sur la machine.', ['Pousse la jambe vers l’arrière en serrant le fessier.', 'Reviens lentement.'], ['Se cambrer.', 'Balancer la jambe.']),
  'mollets-debout': G(1, 'Épaules sous les appuis, avant des pieds sur la marche, talons dans le vide.', ['Monte sur la pointe des pieds le plus haut possible.', 'Redescends jusqu’à l’étirement.'], ['Plier les genoux.', 'Rebondir en bas.']),
  'mollets-assis': G(1, 'Assis, genoux sous les appuis, avant des pieds sur la marche.', ['Monte les talons le plus haut possible.', 'Redescends lentement.'], ['Amplitude trop courte.', 'Rebondir.']),
  'kettlebell-swing': G(2, 'Pieds un peu plus larges que les hanches, kettlebell devant toi, dos plat.', ['Fais passer la kettlebell entre les jambes en reculant les hanches.', 'Projette les hanches en avant pour la faire monter à hauteur de poitrine.'], ['Lever avec les bras.', 'Faire un squat au lieu d’une charnière de hanche.']),
  'front-squat': G(3, 'Barre posée sur l’avant des épaules, coudes hauts, pieds largeur d’épaules.', ['Descends en gardant le buste très droit et les coudes hauts.', 'Remonte en poussant le sol.'], ['Coudes qui tombent.', 'Dos qui s’arrondit.']),
  'fentes-arriere': G(1, 'Debout, mains sur les hanches.', ['Recule une jambe et descends jusqu’à ce que le genou arrière frôle le sol.', 'Reviens en poussant sur le pied avant.'], ['Buste qui s’effondre en avant.', 'Genou avant qui rentre.']),
  'step-up': G(1, 'Face à un banc stable, haltères en main.', ['Pose un pied entier sur le banc et monte en poussant sur cette jambe.', 'Redescends sous contrôle.'], ['Pousser avec la jambe restée au sol.', 'Banc trop haut.']),
  'pont-fessier': G(1, 'Allongé sur le dos, genoux fléchis, pieds à plat près des fesses.', ['Monte les hanches en serrant les fessiers.', 'Redescends lentement.'], ['Se cambrer en haut.', 'Pousser sur la pointe des pieds.']),
  'sdt-sumo': G(3, 'Pieds très écartés, pointes ouvertes, mains à l’intérieur des jambes, dos plat.', ['Pousse le sol en écartant les genoux, barre collée aux jambes.', 'Termine debout, puis redescends en contrôlant.'], ['Genoux qui rentrent.', 'Hanches qui montent avant la barre.']),
  'sdt-roumain-halteres': G(1, 'Debout, haltères devant les cuisses, genoux légèrement fléchis.', ['Recule les hanches en descendant les haltères le long des jambes, dos plat.', 'Remonte en poussant les hanches en avant.'], ['Arrondir le dos.', 'Descendre plus bas que ta souplesse.']),
  'good-morning': G(3, 'Barre légère sur le haut du dos, genoux légèrement fléchis.', ['Penche le buste en reculant les hanches, dos plat.', 'Remonte en poussant les hanches en avant.'], ['Charge lourde : exercice à garder léger.', 'Arrondir le dos.']),
  nordic: G(3, 'À genoux sur un tapis, chevilles bloquées par un partenaire ou un support.', ['Descends le buste vers l’avant le plus lentement possible, corps droit.', 'Rattrape-toi avec les mains et remonte en t’aidant au début.'], ['Plier les hanches.', 'En faire beaucoup d’un coup : courbatures fortes les premières fois.']),
  'mollets-pdc': G(1, 'Avant des pieds sur une marche, une main sur un mur pour l’équilibre.', ['Monte sur la pointe des pieds.', 'Redescends talons sous la marche.'], ['Rebondir.', 'Plier les genoux.']),
  chaise: G(1, 'Dos contre un mur, descends jusqu’à cuisses parallèles au sol, genoux au-dessus des chevilles.', ['Tiens la position en respirant normalement.', 'Remonte en glissant le long du mur.'], ['Genoux qui dépassent les orteils.', 'Bloquer la respiration.']),
  // Abdos
  crunch: G(1, 'Allongé, genoux fléchis, mains près des tempes.', ['Enroule le haut du dos pour décoller les omoplates.', 'Redescends lentement.'], ['Tirer sur la nuque.', 'Se relever complètement.']),
  'crunch-poulie': G(2, 'À genoux face à la poulie haute, corde tenue près de la tête.', ['Enroule le buste vers le sol en contractant les abdos.', 'Remonte lentement.'], ['Tirer avec les bras.', 'Bouger les hanches.']),
  'releve-jambes': G(3, 'Suspendu à une barre, bras tendus, épaules engagées.', ['Monte les jambes (fléchies ou tendues) en enroulant le bassin.', 'Redescends sans te balancer.'], ['Se balancer.', 'Monter seulement les cuisses sans enrouler le bassin.']),
  gainage: G(1, 'En appui sur les avant-bras et les pointes de pieds, corps aligné.', ['Tiens la position, abdos et fessiers serrés.', 'Respire normalement.'], ['Hanches trop hautes ou trop basses.', 'Bloquer la respiration.']),
  'gainage-lateral': G(1, 'Sur le côté, en appui sur un avant-bras et les pieds empilés, corps aligné.', ['Tiens la position, hanches hautes.', 'Change de côté.'], ['Hanche qui tombe.', 'Coude pas sous l’épaule.']),
  'russian-twist': G(2, 'Assis, buste incliné en arrière, pieds au sol ou décollés.', ['Tourne le buste d’un côté puis de l’autre.', 'Garde le dos droit.'], ['Arrondir le dos.', 'Bouger seulement les bras.']),
  'roue-abdos': G(3, 'À genoux, mains sur la roue sous les épaules.', ['Roule vers l’avant en gardant le dos neutre, aussi loin que tu contrôles.', 'Reviens en contractant les abdos.'], ['Se cambrer.', 'Aller trop loin au début.']),
  'dead-bug': G(1, 'Allongé sur le dos, bras tendus vers le plafond, genoux à 90° au-dessus des hanches.', ['Allonge un bras et la jambe opposée en gardant le bas du dos collé au sol.', 'Reviens et alterne.'], ['Bas du dos qui décolle.', 'Aller trop vite.']),
  'releve-jambes-sol': G(1, 'Allongé sur le dos, mains sous les fesses, jambes tendues.', ['Monte les jambes à la verticale.', 'Redescends lentement sans toucher le sol.'], ['Bas du dos qui se creuse.', 'Lancer les jambes.']),
  'crunch-velo': G(1, 'Allongé, mains près des tempes, genoux pliés au-dessus des hanches.', ['Amène un coude vers le genou opposé en tendant l’autre jambe.', 'Alterne de chaque côté.'], ['Tirer sur la nuque.', 'Aller trop vite.']),
  hollow: G(2, 'Allongé sur le dos, bas du dos collé au sol.', ['Décolle épaules et jambes tendues, bras le long des oreilles.', 'Tiens la position. Plie les genoux pour faciliter.'], ['Bas du dos qui décolle.', 'Bloquer la respiration.']),
  pallof: G(1, 'De profil à la poulie réglée à hauteur de poitrine, poignée tenue à deux mains contre le sternum.', ['Tends les bras devant toi sans laisser le buste tourner.', 'Ramène les mains à la poitrine. Change de côté.'], ['Tourner le buste vers la poulie.', 'Charge trop lourde.']),
  'mountain-climbers': G(1, 'En position de pompe, bras tendus, corps aligné.', ['Ramène un genou vers la poitrine puis l’autre, en rythme.', 'Garde les hanches basses.'], ['Hanches trop hautes.', 'Mains qui avancent.']),
  // Cardio
  tapis: G(1, 'Démarre à vitesse lente, clé de sécurité attachée.', ['Augmente progressivement la vitesse ou l’inclinaison.', 'Garde une foulée naturelle.'], ['Se tenir aux barres en marche inclinée.', 'Sauter du tapis en marche.']),
  velo: G(1, 'Selle réglée : jambe presque tendue en bas du pédalage.', ['Pédale à une résistance qui te permet de parler par phrases courtes pour l’endurance.', 'Augmente la résistance pour les intervalles.'], ['Selle trop basse (genoux).', 'Résistance trop faible qui fait sauter sur la selle.']),
  rameur: G(2, 'Pieds sanglés, poignée en main, bras tendus, tibias verticaux.', ['Pousse avec les jambes, puis bascule le buste, puis tire les bras.', 'Reviens dans l’ordre inverse : bras, buste, jambes.'], ['Tirer avec les bras en premier.', 'Arrondir le dos.']),
  elliptique: G(1, 'Pieds bien à plat sur les pédales, mains sur les poignées.', ['Effectue des mouvements amples et réguliers.', 'Ajuste la résistance selon l’objectif.'], ['Se pencher sur les poignées.', 'Résistance nulle.']),
  'corde-sauter': G(1, 'Corde réglée : poignées à hauteur des aisselles quand tu marches sur le milieu.', ['Saute sur l’avant des pieds, petits sauts.', 'Fais tourner la corde avec les poignets.'], ['Sauter trop haut.', 'Faire tourner avec les épaules.']),
  burpees: G(2, 'Debout, pieds largeur de hanches.', ['Pose les mains au sol, lance les pieds en arrière en position de pompe.', 'Ramène les pieds et saute bras en l’air.'], ['Atterrir dos creusé.', 'Sacrifier la technique à la vitesse.']),
  'jumping-jacks': G(1, 'Debout, pieds joints, bras le long du corps.', ['Saute en écartant les pieds et en montant les bras au-dessus de la tête.', 'Saute pour revenir à la position de départ.'], ['Atterrir sur les talons.', 'Genoux verrouillés.']),
  'montees-genoux': G(1, 'Debout, sur place, bras fléchis.', ['Monte les genoux à hauteur de hanches en alternant, rapidement.', 'Reste sur l’avant des pieds.'], ['Se pencher en arrière.', 'Genoux trop bas.']),
  'squats-sautes': G(2, 'Debout, pieds largeur d’épaules.', ['Descends en squat puis saute verticalement.', 'Réceptionne-toi en amortissant, genoux dans l’axe.'], ['Atterrir jambes tendues.', 'Genoux qui rentrent à la réception.']),
  stepper: G(1, 'Mains légèrement posées sur les poignées, buste droit.', ['Monte les marches à un rythme régulier.', 'Ajuste la vitesse selon l’objectif.'], ['S’appuyer de tout son poids sur les poignées.', 'Se pencher en avant.']),
};

export const guideOf = (id: string): Guide | undefined => GUIDES[id];
export const levelOf = (id: string): Level => GUIDES[id]?.level ?? 2;

const EQUIP_ORDER: Equipment[] = ['poids_corps', 'halteres', 'machine', 'poulie', 'barre', 'kettlebell', 'autre'];

/**
 * Alternatives : même muscle principal et même façon de noter (charge, poids du corps, durée) d'abord, en privilégiant
 * un autre matériel (machine prise, pas de barre…), puis les exercices qui partagent le muscle en secondaire.
 */
export function alternativesOf(id: string, limit = 5, avoid: Equipment[] = []): Exercise[] {
  const ex = exerciseById(id);
  if (!ex) return [];
  // polyarticulaire (muscles secondaires) remplacé par un polyarticulaire, isolation par une isolation
  const compound = (x: Exercise) => (x.secondary ?? []).length > 0;
  const shared = (x: Exercise) => (x.secondary ?? []).filter((m) => (ex.secondary ?? []).includes(m)).length;
  const score = (x: Exercise) =>
    (x.muscle === ex.muscle ? 0 : 10) + (x.equipment !== ex.equipment ? 0 : 2) + (x.kind === ex.kind ? 0 : 3) + (compound(x) === compound(ex) ? 0 : 4) - shared(x) + Math.abs(levelOf(x.id) - levelOf(ex.id));
  return EXERCISES.filter((x) => x.id !== id && !avoid.includes(x.equipment) && (x.muscle === ex.muscle || (x.secondary ?? []).includes(ex.muscle)) && (x.muscle === 'cardio') === (ex.muscle === 'cardio'))
    .sort((a, b) => score(a) - score(b) || EQUIP_ORDER.indexOf(a.equipment) - EQUIP_ORDER.indexOf(b.equipment) || a.name.localeCompare(b.name, 'fr'))
    .slice(0, limit);
}

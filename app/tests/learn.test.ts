/** Apprendre (src/learn/lessons.ts) : contenu sourcé, quiz valides, glossaire, parcours. */
import { GLOSSARY, LESSONS, THEMES, lessonById, nextLesson, quizScore, searchGlossary, themeProgress } from '../src/learn/lessons';
import { createCheck } from './helpers/check';

const t = createCheck();

// contenu
t.ok(LESSONS.length >= 12, 'au moins 12 leçons (' + LESSONS.length + ')');
t.ok(new Set(LESSONS.map((l) => l.id)).size === LESSONS.length, 'identifiants uniques');
t.ok(LESSONS.every((l) => l.source.trim().length > 10), 'chaque leçon cite une source');
t.ok(LESSONS.every((l) => l.body.length >= 2 && l.keyPoint.length > 10 && l.minutes >= 1 && l.minutes <= 5), 'texte, point clé et durée courte');
t.ok(LESSONS.every((l) => l.quiz.length >= 1), 'chaque leçon a au moins une question');
t.ok(LESSONS.every((l) => l.quiz.every((q) => q.options.length >= 2 && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length && q.why.length > 10)), 'réponse attendue dans les options, explication présente');
t.ok(LESSONS.every((l) => l.quiz.every((q) => new Set(q.options).size === q.options.length)), 'pas deux options identiques');
t.ok(THEMES.every((th) => LESSONS.some((l) => l.theme === th)), 'chaque thème a des leçons');
t.ok(!LESSONS.some((l) => /maigri|perdre du poids vite|régime miracle/i.test(l.body.join(' ') + l.keyPoint)), 'aucune injonction à maigrir');

// parcours
t.ok(nextLesson([])?.id === LESSONS[0].id, 'rien lu : première leçon');
t.ok(nextLesson([LESSONS[0].id])?.id === LESSONS[1].id, 'une lue : la suivante');
t.ok(nextLesson([LESSONS[1].id])?.id === LESSONS[0].id, 'on revient à la première non lue');
t.ok(nextLesson(LESSONS.map((l) => l.id)) === null, 'tout lu : plus de leçon');
const tp = themeProgress([LESSONS[0].id, 'ancienne-lecon']);
t.ok(tp.reduce((s, p) => s + p.total, 0) === LESSONS.length, 'avancement : chaque leçon dans un seul thème');
t.ok(tp.reduce((s, p) => s + p.done, 0) === 1, 'un identifiant inconnu ne compte pas');
t.ok(lessonById('nexiste-pas') === undefined && lessonById(LESSONS[2].id)?.title === LESSONS[2].title, 'lessonById');

// quiz
const L = LESSONS.find((l) => l.quiz.length >= 2)!;
t.ok(quizScore(L, []).answered === 0 && quizScore(L, []).total === L.quiz.length, 'quiz vide');
t.ok(quizScore(L, [L.quiz[0].answer, null]).right === 1 && quizScore(L, [L.quiz[0].answer, null]).answered === 1, 'une bonne réponse sur une répondue');
const wrong = (L.quiz[1].answer + 1) % L.quiz[1].options.length;
t.ok(quizScore(L, [L.quiz[0].answer, wrong]).right === 1 && quizScore(L, [L.quiz[0].answer, wrong]).answered === 2, 'une fausse ne compte pas comme juste');
t.ok(quizScore(L, [99]).answered === 0, 'réponse hors limites ignorée');

// glossaire
t.ok(GLOSSARY.length >= 20 && new Set(GLOSSARY.map((g) => g.term)).size === GLOSSARY.length, 'glossaire sans doublon');
t.ok(searchGlossary('').length === GLOSSARY.length, 'recherche vide : tout');
t.ok(searchGlossary('serie')[0].term.startsWith('Série'), 'recherche sans accent, le mot lui-même en premier');
t.ok(searchGlossary('RPE')[0].term === 'RPE', 'RPE trouvé');
t.ok(searchGlossary('zzz').length === 0, 'aucun résultat');

console.log(t.count() + ' vérifications OK');

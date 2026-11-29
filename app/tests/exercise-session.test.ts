/** Séances caméra complètes (src/pose/exerciseSession.ts) : pompes, squats, gainage, de « personne vu » à « réussi ». */
import { ExerciseSession, plankPhrase, START_PHRASE } from '../src/pose/exerciseSession';
import type { PoseEvent, PosePoint } from '../modules/fitaia-pose';

let n = 0;
const ok = (c: boolean, m: string) => { n++; if (!c) throw new Error('FAIL ' + m); console.log('ok', m); };
const W = 720, H = 1280, ASPECT = W / H;
const P = (x: number, y: number, c = 0.9): PosePoint => ({ x: x / W, y: y / H, c });
type J = Record<'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle', PosePoint>;
const ev = (pts: J | null, t: number): PoseEvent => (pts ? { found: true, side: 'left', points: pts, left: pts, right: pts, aspect: ASPECT, ts: t } : { found: false, ts: t });

/** Pompe de profil (corps allongé), coude à `deg`. */
function push(deg: number): J {
  const th = Math.max(1, Math.min(179.9, deg));
  const d = 60 / Math.tan((th * Math.PI) / 360);
  return { shoulder: P(160, 700), elbow: P(160 + d, 760), wrist: P(160, 820), hip: P(400, 715), knee: P(520, 722), ankle: P(640, 730) };
}
/** Squat de profil (debout), genou à `deg`. */
function squat(deg: number): J {
  const th = (deg * Math.PI) / 180;
  const knee = { x: 360, y: 900 }, ankle = { x: 360, y: 1100 };
  const hip = { x: knee.x + 200 * Math.sin(th), y: knee.y + 200 * Math.cos(th) };
  return { shoulder: P(hip.x - 20, hip.y - 260), elbow: P(hip.x, hip.y - 180), wrist: P(hip.x + 20, hip.y - 100), hip: P(hip.x, hip.y), knee: P(knee.x, knee.y), ankle: P(ankle.x, ankle.y) };
}
/** Gainage de profil ; `sag` = hanches qui tombent (px). */
function plank(sag = 0): J {
  return { shoulder: P(160, 760), elbow: P(160, 830), wrist: P(230, 830), hip: P(400, 770 + sag), knee: P(520, 775), ankle: P(640, 780) };
}

const step = 1000 / 15;
function run(s: ExerciseSession, frames: (J | null)[], t0: number) {
  let t = t0;
  const all = frames.map((f) => { const o = s.frame(ev(f, t)); t += step; return o; });
  return { outs: all, t, says: all.flatMap((o) => o.says.map((x) => x.text)) };
}
const hold = (f: J, k: number) => Array.from({ length: k }, () => f);

// ── Pompes : 5 pompes de bout en bout
const sp = new ExerciseSession('pushups', 5);
let r = run(sp, [...hold(null as unknown as J, 25), ...hold(push(175), 15)], 0);
ok(r.says.some((x) => /ne te vois pas/.test(x)) && r.says.some((x) => /C’est bon/.test(x)), 'pompes : « je ne te vois pas » puis « c’est bon »');
const rep = [175, 175, 150, 120, 95, 85, 80, 85, 100, 130, 160, 172, 176, 178];
let t = r.t;
for (let i = 0; i < 5; i++) { r = run(sp, rep.map(push), t); t = r.t; }
ok(sp.done && sp.count === 5, 'pompes : 5 comptées, défi terminé');
ok(sp.frame(ev(push(80), t)).says.length === 0, 'pompes : plus rien n’est dit une fois terminé');

// ── Squats : visibles debout, comptés, demi-squat refusé avec la bonne phrase
const ss = new ExerciseSession('squats', 3);
r = run(ss, hold(squat(178), 15), 0);
ok(r.says.some((x) => /cuisses parallèles/.test(x)), 'squats : « c’est bon » propre aux squats');
const sq = [178, 178, 160, 130, 100, 90, 85, 90, 110, 140, 165, 175, 178, 178];
t = r.t;
r = run(ss, sq.map(squat), t); t = r.t;
ok(ss.count === 1, 'squats : un squat complet compté');
r = run(ss, [178, 150, 125, 120, 130, 160, 176, 178, 178].map(squat), t); t = r.t;
ok(ss.count === 1 && r.says.some((x) => /cuisses parallèles au sol/.test(x)), 'squats : demi-squat refusé, « descends plus bas »');
for (let i = 0; i < 2; i++) { r = run(ss, sq.map(squat), t); t = r.t; }
ok(ss.done && ss.count === 3, 'squats : 3 comptés, terminé');

// ── Gainage : le chrono tourne seulement aligné, annonces vocales, terminé à 20 s
const sg = new ExerciseSession('plank', 20);
r = run(sg, hold(plank(), 12), 0); t = r.t;
ok(r.says.some((x) => /gainage/.test(x)), 'gainage : « c’est bon » propre au gainage');
r = run(sg, hold(plank(), 15 * 11), t); t = r.t;
ok(sg.count >= 10 && r.says.some((x) => /10 secondes/.test(x)), 'gainage : 10 s annoncées (' + sg.count + ' s)');
const before = sg.count;
r = run(sg, hold(plank(140), 15 * 4), t); t = r.t;
ok(sg.count <= before + 2 && r.says.some((x) => /hanches/.test(x)), 'gainage : hanches basses, chrono en pause et correction dite');
r = run(sg, hold(plank(), 15 * 12), t); t = r.t;
ok(sg.done && r.says.some((x) => /Gainage réussi/.test(x)), 'gainage : terminé, « gainage réussi »');
// debout bien droit = pas du gainage
const sd = new ExerciseSession('plank', 5);
const standing: J = { shoulder: P(360, 400), elbow: P(360, 520), wrist: P(360, 640), hip: P(360, 700), knee: P(360, 900), ankle: P(360, 1100) };
run(sd, hold(standing, 15 * 8), 0);
ok(sd.count === 0 && !sd.done, 'gainage : debout bien droit, le chrono ne tourne pas');

ok(plankPhrase(50, 60) === 'Encore 10 secondes, tiens bon.' && plankPhrase(58, 60) === '2' && plankPhrase(20, 60) === '20 secondes.' && plankPhrase(21, 60) === undefined, 'gainage : annonces aux bons moments');
ok(Object.values(START_PHRASE).every((x) => /écran vers toi/.test(x)), 'toutes les consignes de départ : téléphone écran vers soi (caméra avant)');
console.log(n + ' tests séances caméra OK');

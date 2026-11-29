/**
 * Guidage de placement pour les défis caméra : dit à la personne, à la voix et à l'écran, si on la voit, ce qui manque
 * et quand elle est bien placée (avec un bip). Pur, sans React, testé (tests/placement-guide.test.ts).
 *
 * Entrée : les images analysées par le module de pose (≈ 15 par seconde), y compris « personne vu ».
 * Sortie : au plus un message à la fois ; la voix ne répète pas la même consigne avant quelques secondes.
 */
import { THRESH, type Pose, type Pt } from './repCounter';

export type GuideFrame = { found: boolean; ts: number; pose?: Pose };
export type GuideStatus = 'searching' | 'partial' | 'ready';
export type GuideOutput = {
  status: GuideStatus;
  /** Texte à afficher (absent = ne rien changer). */
  text?: string;
  kind?: 'info' | 'bad' | 'good';
  /** Phrase à dire (absent = se taire). */
  say?: string;
  /** Vrai à l'instant où la personne devient bien placée : jouer le bip. */
  beep?: boolean;
};

export const GUIDE = {
  /** Temps sans personne avant de le dire. */
  missMs: 1200,
  /** Corps entier vu en continu pendant ce temps = bien placé. */
  readyMs: 700,
  /** Corps perdu pendant ce temps = plus bien placé. */
  lostMs: 1500,
  /** Même consigne pas répétée avant… */
  repeatMs: 7000,
  /** Deux consignes différentes espacées d'au moins… */
  gapMs: 2500,
  /** Marge au bord de l'image : un point plus près du bord = la personne est coupée. */
  edge: 0.03,
  /** Bien placé mais rien ne se passe : la voix relance au bout de… (elle ne se tait jamais plus longtemps). */
  idleMs: 9000,
} as const;

export const PHRASES = {
  nobody: 'Je ne te vois pas. Pose le téléphone debout au sol, écran vers toi, à deux mètres, et mets-toi de profil.',
  legs: 'Je ne vois pas tes jambes. Éloigne un peu le téléphone.',
  arms: 'Je ne vois pas ton bras. Tourne-toi bien de profil, côté téléphone.',
  torso: 'Je ne vois pas ton buste. Mets-toi bien face à l’écran, de profil.',
  edge: 'Tu sors de l’image. Recule un peu le téléphone.',
  ready: 'C’est bon, je te vois en entier. Bras tendus, et descends quand tu veux.',
  lost: 'Je ne te vois plus en entier.',
  go: 'Je te vois bien. Descends, poitrine près du sol, puis remonte bras tendus.',
} as const;

/** Relance vocale : pendant le défi, la voix ne reste jamais muette plus de quelques secondes. */
export class CoachPacer {
  private last = 0;
  /** À appeler à chaque phrase dite (consigne, comptage, correction). */
  note(ts: number) {
    this.last = ts;
  }
  reset(ts = 0) {
    this.last = ts;
  }
  /** Phrase de relance si la personne est bien placée et que rien n'a été dit depuis un moment. */
  idle(ts: number, ready: boolean, count: number, target: number, goPhrase: string = PHRASES.go): string | undefined {
    if (!ready || ts - this.last < GUIDE.idleMs) return undefined;
    this.last = ts;
    if (count <= 0) return goPhrase;
    const left = target - count;
    return left === 1 ? 'Encore une, tu y es presque.' : 'Continue, encore ' + left + '.';
  }
}

type Missing = keyof Pick<typeof PHRASES, 'legs' | 'arms' | 'torso' | 'edge'>;

const ok = (q: Pt) => q.c >= THRESH.minConfidence;

export type Exercise = 'pushups' | 'squats' | 'plank';

/** Phrase dite quand la personne devient bien placée, selon l'exercice. */
export const READY_PHRASE: Record<Exercise, string> = {
  pushups: PHRASES.ready,
  squats: 'C’est bon, je te vois en entier. Descends, cuisses parallèles au sol, puis remonte.',
  plank: 'C’est bon, je te vois en entier. Mets-toi en gainage, corps bien droit. Le chrono part tout seul.',
};

/** Ce qui empêche de compter, ou null si tout le corps utile à cet exercice est visible. */
export function whatIsMissing(p: Pose, ex: Exercise = 'pushups'): Missing | null {
  if (!ok(p.shoulder) || !ok(p.hip)) return 'torso';
  if (ex === 'pushups' && (!ok(p.elbow) || !ok(p.wrist))) return 'arms';
  if (ex === 'squats' ? !ok(p.ankle) || !ok(p.knee) : !ok(p.ankle) && !ok(p.knee)) return 'legs';
  const seen = [p.shoulder, p.elbow, p.wrist, p.hip, p.knee, p.ankle].filter(ok);
  if (seen.some((q) => q.x < GUIDE.edge || q.x > 1 - GUIDE.edge || q.y < GUIDE.edge || q.y > 1 - GUIDE.edge)) return 'edge';
  return null;
}

export class PlacementGuide {
  constructor(private ex: Exercise = 'pushups') {}
  status: GuideStatus = 'searching';
  private startTs: number | null = null;
  private lastSeenFull: number | null = null;
  private fullSince: number | null = null;
  private lastFound: number | null = null;
  private lastSaid: { text: string; ts: number } | null = null;
  private lastText: string | null = null;

  reset() {
    this.status = 'searching';
    this.startTs = null;
    this.lastSeenFull = null;
    this.fullSince = null;
    this.lastFound = null;
    this.lastSaid = null;
    this.lastText = null;
  }

  get ready() {
    return this.status === 'ready';
  }

  private speakable(text: string, ts: number): string | undefined {
    const l = this.lastSaid;
    if (l && l.text === text && ts - l.ts < GUIDE.repeatMs) return undefined;
    if (l && l.text !== text && ts - l.ts < GUIDE.gapMs) return undefined;
    this.lastSaid = { text, ts };
    return text;
  }

  private show(out: GuideOutput, text: string, kind: 'info' | 'bad' | 'good', ts: number): GuideOutput {
    if (text !== this.lastText) {
      this.lastText = text;
      out.text = text;
      out.kind = kind;
    }
    const say = this.speakable(text, ts);
    if (say) out.say = say;
    return out;
  }

  update(f: GuideFrame): GuideOutput {
    const ts = f.ts;
    if (this.startTs == null) this.startTs = ts;
    const missing = f.found && f.pose ? whatIsMissing(f.pose, this.ex) : null;
    const full = f.found && !!f.pose && missing == null;
    if (f.found) this.lastFound = ts;

    if (full) {
      this.lastSeenFull = ts;
      if (this.fullSince == null) this.fullSince = ts;
    } else {
      this.fullSince = null;
    }

    const out: GuideOutput = { status: this.status };

    if (this.status === 'ready') {
      if (full) return out;
      if (this.lastSeenFull != null && ts - this.lastSeenFull < GUIDE.lostMs) return out; // courte perte tolérée
      this.status = out.status = f.found ? 'partial' : 'searching';
      this.lastSaid = null; // toujours annoncé : la personne doit savoir qu'on ne compte plus
      return this.show(out, PHRASES.lost, 'bad', ts);
    }

    if (full) {
      if (ts - (this.fullSince ?? ts) >= GUIDE.readyMs) {
        this.status = out.status = 'ready';
        out.beep = true;
        // la phrase « c'est bon » passe toujours, même juste après une autre consigne
        this.lastSaid = null;
        return this.show(out, READY_PHRASE[this.ex], 'good', ts);
      }
      return out;
    }

    if (f.found && missing) {
      this.status = out.status = 'partial';
      return this.show(out, PHRASES[missing], 'bad', ts);
    }

    // personne : on attend un peu avant de le dire (la caméra démarre, la personne se met en place)
    this.status = out.status = 'searching';
    const since = this.lastFound ?? this.startTs;
    if (ts - since >= GUIDE.missMs) return this.show(out, PHRASES.nobody, 'bad', ts);
    return out;
  }
}

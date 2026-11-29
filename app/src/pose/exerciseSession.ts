/**
 * Une séance d'exercice à la caméra (pompes, squats, gainage), sans React : reçoit chaque image analysée et dit quoi
 * afficher, quoi dire, quand biper, combien de répétitions (ou de secondes) sont validées et quand c'est fini.
 * Les écrans ne font que brancher la caméra et la voix dessus. Testé (tests/exercise-session.test.ts).
 */
import type { PoseEvent } from '../../modules/fitaia-pose';
import { PlankTimer, PushupCounter, SquatCounter, unsquash } from './repCounter';
import { CoachPacer, PlacementGuide, type Exercise, type GuideStatus } from './placementGuide';
import { poseForSide } from './sideLock';
import { posturePhrase, rejectWhyPhrase, repPhrase } from '@/coach/repVoice';

export type Say = { text: string; mode: 'now' | 'queue' };
export type SessionOut = {
  placement: GuideStatus;
  says: Say[];
  beep: boolean;
  /** Bip de répétition validée. */
  repBeep: boolean;
  text?: { msg: string; kind: 'info' | 'bad' | 'good' };
  /** Répétitions validées (pompes, squats) ou secondes tenues (gainage). */
  count: number;
  rejected: number;
  done: boolean;
};

export const START_PHRASE: Record<Exercise, string> = {
  pushups: 'Pose le téléphone debout au sol, écran vers toi, à deux mètres sur le côté. Mets-toi de profil, je te dis quand c’est bon.',
  squats: 'Pose le téléphone debout, écran vers toi, à deux ou trois mètres. Mets-toi de profil, debout, je te dis quand c’est bon.',
  plank: 'Pose le téléphone debout au sol, écran vers toi, à deux mètres sur le côté. Mets-toi de profil, je te dis quand c’est bon.',
};

export function squatRejectPhrase(reason: string): string {
  return /buste/.test(reason) ? 'Pas comptée. Garde le buste plus droit.' : 'Pas comptée. Descends plus bas, cuisses parallèles au sol.';
}

/** Ce que dit la voix pendant le gainage, à la seconde `s` sur `target` (rien entre deux annonces). */
export function plankPhrase(s: number, target: number): string | undefined {
  const left = target - s;
  if (left === 10 && target > 15) return 'Encore 10 secondes, tiens bon.';
  if (left > 0 && left <= 3) return String(left);
  if (s > 0 && s % 10 === 0 && left > 10) return s + ' secondes.';
  return undefined;
}

export class ExerciseSession {
  private guide: PlacementGuide;
  private pacer = new CoachPacer();
  private push = new PushupCounter();
  private squat = new SquatCounter();
  private plank: PlankTimer;
  private side: 'left' | 'right' | null = null;
  private lastSecond = -1;
  private lastPlankHint = 0;
  count = 0;
  rejected = 0;
  done = false;

  constructor(readonly ex: Exercise, readonly target: number) {
    this.guide = new PlacementGuide(ex);
    this.plank = new PlankTimer(target);
  }

  reset() {
    this.guide.reset();
    this.pacer.reset();
    this.push.reset();
    this.squat.reset();
    this.plank.reset();
    this.side = null;
    this.lastSecond = -1;
    this.lastPlankHint = 0;
    this.count = 0;
    this.rejected = 0;
    this.done = false;
  }

  frame(ev: PoseEvent): SessionOut {
    const ts = typeof ev.ts === 'number' ? ev.ts : Date.now();
    const out: SessionOut = { placement: this.guide.status, says: [], beep: false, repBeep: false, count: this.count, rejected: this.rejected, done: this.done };
    if (this.done) return out;
    const say = (text: string | undefined, mode: 'now' | 'queue' = 'now') => {
      if (!text) return;
      out.says.push({ text, mode });
      this.pacer.note(ts);
    };
    const show = (msg: string, kind: 'info' | 'bad' | 'good') => {
      out.text = { msg, kind };
    };

    const raw = poseForSide(ev, this.side);
    const wasReady = this.guide.ready;
    const g = this.guide.update({ found: ev.found, ts, pose: raw });
    out.placement = g.status;
    if (g.beep) out.beep = true;
    if (g.say) say(g.say, 'queue');
    if (g.text) show(g.text, g.kind ?? 'info');
    if (!this.guide.ready) {
      if (wasReady) this.side = null;
      return out;
    }
    if (!raw) return out;
    if (!this.side && ev.side) this.side = ev.side;
    const p = unsquash(raw, ev.aspect && ev.aspect > 0 ? ev.aspect : 0.5625);
    const lockedSide = this.side ?? ev.side;
    const p3 = ev.world && lockedSide ? ev.world[lockedSide] : undefined;

    if (this.ex === 'plank') {
      for (const x of this.plank.update(p, ts)) {
        if (x.type === 'done') {
          this.count = x.seconds;
          this.done = true;
          out.repBeep = true;
          say('Gainage réussi, ' + x.seconds + ' secondes. Bravo !');
          show('Gainage réussi : ' + x.seconds + ' secondes tenues.', 'good');
        } else {
          this.count = x.seconds;
          if (x.seconds !== this.lastSecond) {
            this.lastSecond = x.seconds;
            say(plankPhrase(x.seconds, this.target));
            if (x.ok) show('Tiens la position : ' + x.seconds + ' s sur ' + this.target + '.', 'good');
          }
          if (!x.ok && x.reason && ts - this.lastPlankHint > 5000) {
            this.lastPlankHint = ts;
            say(x.reason, 'queue');
            show(x.reason + ' Le chrono est en pause.', 'bad');
          }
        }
      }
    } else {
      const events = this.ex === 'pushups' ? this.push.update(p, p3) : this.squat.update(p);
      for (const x of events) {
        if (x.type === 'rep') {
          this.count = x.count;
          out.repBeep = true;
          say(repPhrase(x.count, this.target));
          if (x.count >= this.target) {
            this.done = true;
          } else {
            show((this.ex === 'pushups' ? 'Pompe ' : 'Squat ') + x.count + ' validé' + (this.ex === 'pushups' ? 'e' : '') + ', amplitude complète.', 'good');
          }
        } else if (x.type === 'rejected') {
          this.rejected++;
          say(this.ex === 'pushups' ? rejectWhyPhrase(x.why, this.rejected) : squatRejectPhrase(x.reason));
          show(x.reason, 'bad');
        } else if (x.type === 'posture') {
          say(posturePhrase, 'queue');
          show(posturePhrase, 'info');
        }
      }
      const inPosition = this.ex === 'pushups' ? this.push.inPosition : true;
      if (!this.done && inPosition) say(this.pacer.idle(ts, true, this.count, this.target, this.ex === 'squats' ? 'Je te vois bien. Descends, cuisses parallèles au sol, puis remonte.' : undefined), 'queue');
    }
    out.count = this.count;
    out.rejected = this.rejected;
    out.done = this.done;
    return out;
  }
}

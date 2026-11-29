import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { isPoseAvailable, type PoseEvent } from '../../modules/fitaia-pose';
import { ExerciseSession, START_PHRASE } from './exerciseSession';
import type { Exercise, GuideStatus } from './placementGuide';
import { playSfx, prepareVoice, setFocus, speak, stopVoice } from '@/services/sound';

/** Détection de posture réelle disponible ? (module natif iOS, version compilée uniquement) */
export const poseReady = isPoseAvailable && Platform.OS === 'ios';

const KEEP_AWAKE_TAG = 'fitaia-exercice-camera';

export type ExerciseCallbacks = {
  onBegin?: () => void;
  onDone: (count: number, rejected: number) => void;
  onStop?: () => void;
};

/**
 * Un exercice à la caméra (pompes, squats, gainage) : caméra AVANT par défaut (la personne se voit), bouton pour
 * basculer, voix qui guide et compte, écran allumé. Dès qu'on quitte l'exercice (Arrêter, autre onglet, app en
 * arrière-plan, écran fermé), la caméra s'arrête et la voix se tait immédiatement, phrases en attente comprises.
 */
export function useExerciseCamera(ex: Exercise, target: number, cb: ExerciseCallbacks) {
  const [running, setRunning] = useState(false);
  const [count, setCount] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [fbKind, setFbKind] = useState<'info' | 'bad' | 'good'>('info');
  const [placement, setPlacement] = useState<GuideStatus>('searching');
  const [lastPose, setLastPose] = useState<PoseEvent | null>(null);
  const [position, setPosition] = useState<'front' | 'back'>('front');
  const session = useRef(new ExerciseSession(ex, target));
  const runningRef = useRef(false);
  const lastDraw = useRef(0);
  const cbRef = useRef(cb);
  useEffect(() => {
    cbRef.current = cb;
  });

  useEffect(() => {
    if (poseReady) prepareVoice();
  }, []);

  /** Arrêt complet : plus de caméra, plus de voix, plus d'écran forcé allumé. */
  const halt = useCallback(() => {
    runningRef.current = false;
    setRunning(false);
    stopVoice();
    setFocus(false);
    try {
      deactivateKeepAwake(KEEP_AWAKE_TAG);
    } catch {
      // rien à relâcher
    }
  }, []);

  const start = useCallback(() => {
    if (runningRef.current) return;
    if (session.current.target !== target) session.current = new ExerciseSession(ex, target);
    session.current.reset();
    runningRef.current = true;
    lastDraw.current = 0;
    setRunning(true);
    setCount(0);
    setPlacement('searching');
    setLastPose(null);
    setPosition('front');
    setFeedback(START_PHRASE[ex]);
    setFbKind('info');
    setFocus(true);
    speak(START_PHRASE[ex]);
    activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => {});
    cbRef.current.onBegin?.();
  }, [ex, target]);

  const stop = useCallback(() => {
    if (!runningRef.current) return;
    halt();
    cbRef.current.onStop?.();
  }, [halt]);

  // Quitter l'onglet : on arrête tout.
  useFocusEffect(
    useCallback(() => {
      return () => stop();
    }, [stop]),
  );

  // App en arrière-plan (bouton Accueil, appel, écran verrouillé) : on arrête tout.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (st) => {
      if (st !== 'active') stop();
    });
    return () => sub.remove();
  }, [stop]);

  // Écran démonté : on arrête tout.
  useEffect(() => () => {
    if (runningRef.current) halt();
  }, [halt]);

  const onPose = useCallback((e: { nativeEvent: PoseEvent }) => {
    if (!runningRef.current) return; // images arrivées après l'arrêt : ignorées, rien n'est dit
    const ev = e.nativeEvent;
    const ts = typeof ev.ts === 'number' ? ev.ts : Date.now();
    if (ts - lastDraw.current >= 100 || !ev.found) {
      lastDraw.current = ts;
      setLastPose(ev);
    }
    const out = session.current.frame(ev);
    setPlacement(out.placement);
    if (out.beep || out.repBeep) playSfx('rep');
    for (const s of out.says) speak(s.text, s.mode);
    if (out.text) {
      setFeedback(out.text.msg);
      setFbKind(out.text.kind);
    }
    setCount(out.count);
    if (out.done) {
      runningRef.current = false;
      setRunning(false);
      try {
        deactivateKeepAwake(KEEP_AWAKE_TAG);
      } catch {
        // rien
      }
      // la dernière phrase (« défi réussi ») va jusqu'au bout, puis le mode silencieux reprend la main
      setTimeout(() => {
        if (!runningRef.current) setFocus(false);
      }, 3500);
      cbRef.current.onDone(out.count, out.rejected);
    }
  }, []);

  const onError = useCallback((e: { nativeEvent: { message: string } }) => {
    stop();
    setFeedback(e.nativeEvent.message);
    setFbKind('bad');
  }, [stop]);

  const toggleCamera = useCallback(() => {
    setPosition((p) => (p === 'front' ? 'back' : 'front'));
    setLastPose(null);
  }, []);

  return { ready: poseReady, running, count, feedback, fbKind, placement, lastPose, position, start, stop, onPose, onError, toggleCamera };
}

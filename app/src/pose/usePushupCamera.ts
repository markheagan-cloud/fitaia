import { useGame } from '@/store/useGame';
import { useExerciseCamera, poseReady } from './useExerciseCamera';

export { poseReady };

/**
 * Défi « pompes » du jour à la caméra : la séance (caméra avant, voix, comptage) vient de useExerciseCamera ;
 * ce crochet la relie au défi du jour (début, réussite récompensée, arrêt).
 */
export function usePushupCamera(target = 5) {
  const pushDone = useGame((s) => s.pushDone);
  const begin = useGame((s) => s.pushBeginReal);
  const finish = useGame((s) => s.pushFinish);
  const abort = useGame((s) => s.pushAbort);
  const cam = useExerciseCamera('pushups', target, {
    onBegin: begin,
    onDone: (_count, rejected) => finish(rejected, target),
    onStop: abort,
  });
  return { ...cam, pushDone, begin: cam.start, abort: cam.stop };
}

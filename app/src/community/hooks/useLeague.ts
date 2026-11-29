import { useMemo } from 'react';
import { useEco } from '@/store/useEco';
import { leagueWeek, weeklyLeague } from '../services/league';
import type { SocialEngine } from '../services/engine';

/** Mes PF de la semaine d'après le registre du téléphone (0 si le compte date d'une autre semaine). */
export function useMyWeekPoints(now: number): number {
  const account = useEco((s) => s.account);
  return account && account.weekKey === leagueWeek(now) ? account.weeklyPoints : 0;
}

export function useLeague(engine: SocialEngine, myId: string, now: number) {
  const myWeek = useMyWeekPoints(now);
  // engine change à chaque rendu (useSocial) : on dépend de son état, qui ne change que quand la Communauté change
  const state = engine.s;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => weeklyLeague(engine, myId, now, myWeek), [state, myId, now, myWeek]);
}

-- =====================================================================================================
-- FITAIA 2.0, lot 4b : ligue de la semaine (Communauté).
-- Dépend de 0001, 0003, 0006 (vue community_cards v3, sync_my_points).
--
-- Principe : chaque membre a un « point de départ » de la semaine (league_base = ses Points FITAIA au premier
-- envoi de la semaine, lundi 0 h heure de Paris). Les PF de la semaine = points actuels - point de départ.
--  * personne ne peut écrire league_week ni league_base (colonnes hors des droits de mise à jour du client) ;
--  * à l'adhésion ou au premier envoi après cette migration, le départ = points actuels : l'historique ne compte pas ;
--  * PF de la semaine bornés à 3000 (au-delà du maximum quotidien des règles × 7 : valeur douteuse) ;
--  * visibles dans la carte publique comme le niveau (level_points l'est déjà), avec les mêmes masquages
--    (blocage, profil caché).
-- =====================================================================================================

alter table public.community_profiles
  add column if not exists league_week date,
  add column if not exists league_base integer not null default 0 check (league_base >= 0);

create or replace function public.league_week_of(t timestamptz) returns date
language sql immutable as $$ select (date_trunc('week', t at time zone 'Europe/Paris'))::date $$;

create or replace function public.sync_my_points(p integer) returns void
language plpgsql security definer set search_path = public as $$
declare
  wk date := public.league_week_of(now());
  np integer := least(greatest(p, 0), 50000);
begin
  if auth.uid() is null then raise exception 'non connecté' using errcode = 'P0001'; end if;
  update public.community_profiles
     set league_base = case
                         when league_week is null then greatest(points, np)   -- premier envoi : l'historique ne compte pas
                         when league_week <> wk then points                    -- nouvelle semaine : départ = points d'avant
                         else league_base end,
         league_week = wk,
         points = greatest(points, np),
         last_active_at = now()
   where user_id = auth.uid();
end $$;
revoke execute on function public.sync_my_points(integer) from public, anon;
grant execute on function public.sync_my_points(integer) to authenticated;

-- Carte publique v4 : une colonne ajoutée EN FIN de liste (compatible avec les versions de l'app déjà publiées).
create or replace view public.community_cards as
select
  p.user_id,
  p.display_name,
  p.avatar_id,
  p.language,
  greatest(p.points, p.highest_historical_points)                                                  as level_points,
  p.helpfulness_score,
  p.joined_at,
  p.last_active_at,
  case when p.user_id = auth.uid() or p.show_age then p.age_range end                              as age_range,
  case when p.user_id = auth.uid() or p.show_country then p.country_optional end                   as country,
  case when p.user_id = auth.uid() or p.show_goal then p.goal_category end                         as goal_category,
  (p.user_id = auth.uid() or p.body_progress = 'public'
     or (p.body_progress = 'amis' and public.is_friend(auth.uid(), p.user_id)))                    as show_body_progress,
  (p.user_id <> auth.uid() and (p.allow_messages = 'tous'
     or (p.allow_messages = 'amis' and public.is_friend(auth.uid(), p.user_id))))                  as can_message,
  case when p.status_at > now() - interval '12 hours' then p.status end                            as status,
  case when (p.user_id = auth.uid() or p.need_public) and p.need_at > now() - interval '12 hours'
       then p.need end                                                                             as need,
  p.slots,
  p.activities,
  p.support,
  p.utc_offset,
  p.allow_messages,
  -- ligue de la semaine : PF gagnés depuis lundi 0 h (Paris), bornés (les points viennent du téléphone)
  case when p.league_week = public.league_week_of(now())
       then least(greatest(p.points - p.league_base, 0), 3000) else 0 end                         as week_points
from public.community_profiles p
where auth.uid() is not null
  and (
    p.user_id = auth.uid()
    or (not public.is_blocked(auth.uid(), p.user_id)
        and (p.profile_visible or public.is_friend(auth.uid(), p.user_id)))
  );
revoke all on public.community_cards from anon;
grant select on public.community_cards to authenticated;

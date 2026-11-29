-- Test de 0008_ligue_semaine.sql (après 0001 + 0003 + 0004 + 0005 + 0006 + 0007). Utilisateurs propres à ce test.
\set ON_ERROR_STOP 1
reset role;
create or replace function pg_temp.check(ok boolean, label text) returns void language plpgsql as $$
begin
  if not coalesce(ok, false) then raise exception 'ÉCHEC : %', label; end if;
  raise notice 'ok %', label;
end $$;
create or replace function pg_temp.fails(q text, label text) returns void language plpgsql as $$
begin
  begin execute q; exception when others then raise notice 'ok % (refusé : %)', label, sqlerrm; return; end;
  raise exception 'ÉCHEC : % (aurait dû être refusé)', label;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

insert into auth.users values ('00000000-0000-0000-0000-0000000000f1'), ('00000000-0000-0000-0000-0000000000f2'), ('00000000-0000-0000-0000-0000000000f3');
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
insert into public.community_profiles (user_id, display_name, avatar_id, age_range, goal_category, slots, activities, support)
values ('00000000-0000-0000-0000-0000000000f1', 'Lina', 'moi', '25-30', 'muscler', '{soir}', '{salle}', '{defi}');
-- premier envoi : 1200 PF accumulés avant d'adhérer ne comptent pas dans la semaine
select public.sync_my_points(1200);
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 0, 'adhésion : l''historique ne compte pas dans la semaine');
select public.sync_my_points(1265);
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 65, 'PF gagnés ensuite comptés (65)');
select public.sync_my_points(1000);
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 65, 'un envoi plus bas ne retire rien');
select pg_temp.fails($q$update public.community_profiles set league_base = 0 where user_id = auth.uid()$q$, 'le départ de la semaine n''est pas modifiable par le téléphone');
select pg_temp.fails($q$update public.community_profiles set league_week = '2020-01-06' where user_id = auth.uid()$q$, 'la semaine n''est pas modifiable par le téléphone');

set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f2';
insert into public.community_profiles (user_id, display_name, avatar_id, age_range, goal_category, slots, activities, support)
values ('00000000-0000-0000-0000-0000000000f2', 'Yanis', 'moi', '25-30', 'perdre', '{soir}', '{marche}', '{defi}');
select public.sync_my_points(0);
select public.sync_my_points(40);
select pg_temp.check((select week_points from public.community_cards where user_id = '00000000-0000-0000-0000-0000000000f1') = 65, 'un autre membre voit les PF de la semaine de Lina');
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 40, 'Yanis : 40 PF');
select public.sync_my_points(45000);
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 3000, 'PF de la semaine bornés à 3000');

-- nouvelle semaine : on simule un dernier envoi la semaine précédente
reset role;
update public.community_profiles set league_week = public.league_week_of(now()) - 7 where user_id = '00000000-0000-0000-0000-0000000000f1';
set role authenticated;
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f2';
select pg_temp.check((select week_points from public.community_cards where user_id = '00000000-0000-0000-0000-0000000000f1') = 0, 'semaine passée : 0 tant que Lina n''a rien envoyé cette semaine');
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f1';
select public.sync_my_points(1300);
select pg_temp.check((select week_points from public.community_cards where user_id = auth.uid()) = 35, 'nouvelle semaine : départ = points de la semaine passée (1265), 35 PF');
select pg_temp.check((select league_week from public.community_profiles where user_id = auth.uid()) = public.league_week_of(now()), 'semaine mise à jour');

-- blocage : la ligue suit les masquages de la carte publique
set request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000f3';
insert into public.community_profiles (user_id, display_name, avatar_id, age_range, goal_category, slots, activities, support)
values ('00000000-0000-0000-0000-0000000000f3', 'Sam', 'moi', '25-30', 'garder', '{soir}', '{marche}', '{defi}');
insert into public.blocks (blocker_id, blocked_id) values (auth.uid(), '00000000-0000-0000-0000-0000000000f2');
select pg_temp.check(not exists (select 1 from public.community_cards where user_id = '00000000-0000-0000-0000-0000000000f2'), 'membre bloqué absent de la ligue');
select pg_temp.check(public.league_week_of('2026-11-29 22:59:00+00') = '2026-11-23', 'dimanche 23 h 59 à Paris (hiver, UTC+1) = encore la semaine du 23/11');
select pg_temp.check(public.league_week_of('2026-11-29 23:00:00+00') = '2026-11-30', 'lundi 0 h 00 à Paris = semaine du 30/11');
reset role;
\echo 'TESTS SQL LIGUE DE LA SEMAINE OK'

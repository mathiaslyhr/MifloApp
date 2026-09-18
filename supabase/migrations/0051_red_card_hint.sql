-- Miflo: Red Card deals the faker ONE clue about the secret player.
--
-- Before this the faker was told nothing at all and had to bluff through up to
-- ten app questions about a player they had never seen, against detectives all
-- looking at a portrait. They were usually obvious in round one. Now the host
-- ships one coarse, always-true clue per candidate ("A forward", "Brazilian",
-- "In their 30s") and the server keeps only the one for the index it picked.
--
-- The host still never learns the secret: it ships clues for the WHOLE pool,
-- which tells it nothing it did not already know from shipping the pool itself.
-- Clue text is never stored — `hint` holds an opaque `axis:value` token so each
-- device localizes it (same contract as the question ids). Everything about a
-- clue is derived from the dataset at deal time, so nothing here needs upkeep;
-- see src/games/red-card/hints.ts.
--
-- BACKWARD COMPATIBLE BOTH WAYS. `p_hints` is appended LAST with a default, and
-- PostgREST resolves by argument name, so live installs on the 4-argument form
-- keep starting hands and simply store no clue. Guests on an older build ignore
-- the extra `hint` column that get_my_red_card_role now returns.
--
-- Function bodies are copied UNCHANGED from 0050_red_card_min_players.sql (the
-- current live definitions) except for the clue plumbing: the p_hints argument,
-- its length check, capturing the picked index, and storing the clue.

alter table public.red_card_secrets
  add column if not exists hint text;

-- Adding p_hints makes a NEW overload; `create or replace` would leave the old
-- 4-arg form in place, and a 4-arg named call from a live install would then
-- match both (PGRST203 ambiguous). Drop the old signatures first.
drop function if exists public.start_red_card_game(uuid, text[], int, text[]);
drop function if exists public.restart_red_card_game(uuid, text[], int, text[]);

-- ── Red Card: host starts a hand ──────────────────────────────────────────────

create or replace function public.start_red_card_game(
  p_room_id      uuid,
  p_pool         text[],
  p_rounds       int,
  p_question_ids text[],
  -- Parallel to p_pool: the faker's clue if the server lands on that index.
  -- Defaults to null so installs on builds that predate clues keep working.
  p_hints        text[] default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid       uuid := auth.uid();
  v_players   jsonb;
  v_scores    jsonb;
  v_imposter  uuid;
  v_footballer text;
  v_idx       int;
  v_hint      text;
  v_state     jsonb;
begin
  if not exists (
    select 1 from public.rooms
    where id = p_room_id and host_id = v_uid and status = 'lobby'
  ) then
    raise exception 'Only the host can start a game from the lobby';
  end if;

  -- 1 imposter + >= 2 detectives, or the vote is a forced mutual pick.
  if (select count(*) from public.players where room_id = p_room_id) < 3 then
    raise exception 'Red Card needs at least 3 players';
  end if;

  -- Guard the secret: a tiny pool would let a malicious host know the footballer
  -- (and thus cheat if they turn out to be the imposter). The client ships the
  -- full set of illustrated players; this floor blocks a shrunk pool.
  if p_pool is null or coalesce(array_length(p_pool, 1), 0) < 12 then
    raise exception 'Footballer pool too small';
  end if;

  -- Clues are optional, but a mismatched array would deal a clue about a
  -- DIFFERENT player, which is worse than none at all.
  if p_hints is not null
     and coalesce(array_length(p_hints, 1), 0) <> array_length(p_pool, 1) then
    raise exception 'Hint count does not match pool';
  end if;

  if p_rounds is null or p_rounds < 2 or p_rounds > 10 then
    raise exception 'Round count out of range';
  end if;
  -- Question ids are opaque i18n keys (each device localizes its own copy);
  -- only shape is validated here.
  if p_question_ids is null
     or coalesce(array_length(p_question_ids, 1), 0) < p_rounds
     or exists (
       select 1 from unnest(p_question_ids[1:p_rounds]) q
       where q is null or char_length(q) > 8
     ) then
    raise exception 'Bad question ids';
  end if;

  -- Roster snapshot + fresh zero scores.
  select
    jsonb_agg(jsonb_build_object('userId', user_id, 'name', name)),
    jsonb_object_agg(user_id::text, 0)
  into v_players, v_scores
  from public.players
  where room_id = p_room_id;

  select user_id into v_imposter
  from public.players
  where room_id = p_room_id
  order by random()
  limit 1;

  v_idx := 1 + floor(random() * array_length(p_pool, 1))::int;
  v_footballer := p_pool[v_idx];
  -- '' means no clue cleared the client-side coverage floor; store it as null.
  v_hint := nullif(coalesce(p_hints[v_idx], ''), '');

  insert into public.red_card_secrets (room_id, imposter_user_id, footballer_id, hint)
  values (p_room_id, v_imposter, v_footballer, v_hint)
  on conflict (room_id) do update
    set imposter_user_id = excluded.imposter_user_id,
        footballer_id = excluded.footballer_id,
        hint = excluded.hint,
        created_at = now();

  delete from public.red_card_votes where room_id = p_room_id;
  delete from public.red_card_answers where room_id = p_room_id;

  -- turnUserId is JSON null: play_move stays locked until a round resolves
  -- and hands the reveal paging to the host.
  v_state := jsonb_build_object(
    'gameType', 'red-card',
    'phase', 'answering',
    'round', 1,
    'rounds', p_rounds,
    'questionIds', to_jsonb(p_question_ids[1:p_rounds]),
    'turnUserId', null,
    'players', v_players,
    'answeredCount', 0,
    'answerIndex', 0,
    'votedCount', 0,
    'scores', v_scores
  );

  update public.rooms
  set status = 'in_progress',
      game_type = 'red-card',
      game_state = v_state
  where id = p_room_id;
end;
$$;

-- ── Red Card: host plays another hand (Play again) ────────────────────────────

create or replace function public.restart_red_card_game(
  p_room_id      uuid,
  p_pool         text[],
  p_rounds       int,
  p_question_ids text[],
  -- Parallel to p_pool: the faker's clue if the server lands on that index.
  -- Defaults to null so installs on builds that predate clues keep working.
  p_hints        text[] default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid        uuid := auth.uid();
  v_prev       jsonb;
  v_players    jsonb;
  v_scores     jsonb;
  v_imposter   uuid;
  v_footballer text;
  v_idx        int;
  v_hint       text;
  v_state      jsonb;
begin
  select game_state into v_prev
  from public.rooms
  where id = p_room_id and host_id = v_uid and status = 'in_progress';

  if not found then
    raise exception 'Only the host can restart the game';
  end if;

  -- Same floor as the first hand. This is the path that actually bit: a
  -- 3-player hand shrinks to 2 when someone walks out, and Play again used to
  -- deal a broken rematch.
  if (select count(*) from public.players where room_id = p_room_id) < 3 then
    raise exception 'Red Card needs at least 3 players';
  end if;

  if p_pool is null or coalesce(array_length(p_pool, 1), 0) < 12 then
    raise exception 'Footballer pool too small';
  end if;
  -- Clues are optional, but a mismatched array would deal a clue about a
  -- DIFFERENT player, which is worse than none at all.
  if p_hints is not null
     and coalesce(array_length(p_hints, 1), 0) <> array_length(p_pool, 1) then
    raise exception 'Hint count does not match pool';
  end if;

  if p_rounds is null or p_rounds < 2 or p_rounds > 10 then
    raise exception 'Round count out of range';
  end if;
  if p_question_ids is null
     or coalesce(array_length(p_question_ids, 1), 0) < p_rounds
     or exists (
       select 1 from unnest(p_question_ids[1:p_rounds]) q
       where q is null or char_length(q) > 8
     ) then
    raise exception 'Bad question ids';
  end if;

  -- Roster snapshot; carry forward each current player's score (new joiners 0).
  select
    jsonb_agg(jsonb_build_object('userId', user_id, 'name', name)),
    jsonb_object_agg(
      user_id::text,
      coalesce((v_prev->'scores'->>(user_id::text))::int, 0)
    )
  into v_players, v_scores
  from public.players
  where room_id = p_room_id;

  select user_id into v_imposter
  from public.players
  where room_id = p_room_id
  order by random()
  limit 1;

  v_idx := 1 + floor(random() * array_length(p_pool, 1))::int;
  v_footballer := p_pool[v_idx];
  -- '' means no clue cleared the client-side coverage floor; store it as null.
  v_hint := nullif(coalesce(p_hints[v_idx], ''), '');

  insert into public.red_card_secrets (room_id, imposter_user_id, footballer_id, hint)
  values (p_room_id, v_imposter, v_footballer, v_hint)
  on conflict (room_id) do update
    set imposter_user_id = excluded.imposter_user_id,
        footballer_id = excluded.footballer_id,
        hint = excluded.hint,
        created_at = now();

  delete from public.red_card_votes where room_id = p_room_id;
  delete from public.red_card_answers where room_id = p_room_id;

  v_state := jsonb_build_object(
    'gameType', 'red-card',
    'phase', 'answering',
    'round', 1,
    'rounds', p_rounds,
    'questionIds', to_jsonb(p_question_ids[1:p_rounds]),
    'turnUserId', null,
    'players', v_players,
    'answeredCount', 0,
    'answerIndex', 0,
    'votedCount', 0,
    'scores', v_scores
  );

  update public.rooms set game_state = v_state where id = p_room_id;
end;
$$;

-- ── The faker's private role now carries the clue ─────────────────────────────
--
-- Adding an OUT column means the return type changes, which `create or replace`
-- cannot do, so this drops first. Body is otherwise unchanged from 0015: the
-- clue is masked for detectives exactly like footballer_id is for the imposter.

drop function if exists public.get_my_red_card_role(uuid);

create function public.get_my_red_card_role(p_room_id uuid)
returns table (role text, footballer_id text, hint text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if not exists (
    select 1 from public.players
    where room_id = p_room_id and user_id = v_uid
  ) then
    return; -- not a member: no rows
  end if;

  return query
  select
    case when s.imposter_user_id = v_uid then 'imposter' else 'detective' end,
    case when s.imposter_user_id = v_uid then null else s.footballer_id end,
    case when s.imposter_user_id = v_uid then s.hint else null end
  from public.red_card_secrets s
  where s.room_id = p_room_id;
end;
$$;

grant execute on function public.start_red_card_game(uuid, text[], int, text[], text[]) to authenticated;
grant execute on function public.restart_red_card_game(uuid, text[], int, text[], text[]) to authenticated;
grant execute on function public.get_my_red_card_role(uuid) to authenticated;

-- The signature changed, so PostgREST must re-read the schema before the new
-- argument and column are callable.
notify pgrst, 'reload schema';

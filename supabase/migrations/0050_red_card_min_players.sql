-- Miflo: enforce Red Card's 3-player floor server-side.
--
-- Red Card needs 1 imposter + at least 2 detectives. With two players the hand
-- is degenerate: PlayerGrid excludes the voter, so each side has exactly one
-- votable candidate, the mutual vote is forced, and the caught test below
-- (v_impcnt = v_maxcnt) always convicts the imposter. The client now greys the
-- game out under 3 players, but until this migration the floor was pure
-- cosmetics — nothing stopped a stale build, or a rematch after someone left.
--
-- Function bodies are copied UNCHANGED from 0021_round_limits.sql (the current
-- live definitions) except for the single player-count check added to each.

-- ── Red Card: host starts a hand ──────────────────────────────────────────────

create or replace function public.start_red_card_game(
  p_room_id      uuid,
  p_pool         text[],
  p_rounds       int,
  p_question_ids text[]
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

  v_footballer := p_pool[1 + floor(random() * array_length(p_pool, 1))::int];

  insert into public.red_card_secrets (room_id, imposter_user_id, footballer_id)
  values (p_room_id, v_imposter, v_footballer)
  on conflict (room_id) do update
    set imposter_user_id = excluded.imposter_user_id,
        footballer_id = excluded.footballer_id,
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
  p_question_ids text[]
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

  v_footballer := p_pool[1 + floor(random() * array_length(p_pool, 1))::int];

  insert into public.red_card_secrets (room_id, imposter_user_id, footballer_id)
  values (p_room_id, v_imposter, v_footballer)
  on conflict (room_id) do update
    set imposter_user_id = excluded.imposter_user_id,
        footballer_id = excluded.footballer_id,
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

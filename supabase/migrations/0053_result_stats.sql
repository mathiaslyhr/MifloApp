-- 0053: keep how a game went, not only who won it.
--
-- game_results has one row per (game, player) with score, rank and is_winner.
-- This adds `stats`: a small object the game itself decides on, so a new game
-- needs no new column. Hattrick writes, for one board:
--   {"right": 3, "wrong": 1, "turns": 4, "ms": 61200, "points": 6}
--
-- Nothing else changes: same callers, same rules for who may write and read.
-- An app that sends no stats still works, and so does one that sends them to a
-- server without this migration (the old function ignores the extra key).

alter table public.game_results
  add column if not exists stats jsonb;

-- Same as 0031, plus `stats`. Anything that is not a small object is dropped
-- rather than refused, so a bad one can never cost anybody their result.
create or replace function public.record_game_results(
  p_match_id  text,
  p_room_id   uuid,
  p_results   jsonb,
  p_game_type text default 'quiz'
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid   uuid := auth.uid();
  v_room  public.rooms;
  v_total int;
begin
  if coalesce(p_match_id, '') = '' then
    raise exception 'match_id is required';
  end if;

  select * into v_room
  from public.rooms
  where id = p_room_id and host_id = v_uid;

  if not found then
    raise exception 'Only the host can record results';
  end if;

  v_total := coalesce(jsonb_array_length(p_results), 0);

  insert into public.game_results (
    match_id, room_id, room_code, user_id, name, score, rank, is_winner,
    total_players, topic_ids, question_count, game_type, stats
  )
  select
    p_match_id,
    p_room_id,
    v_room.code,
    (r ->> 'user_id')::uuid,
    r ->> 'name',
    (r ->> 'score')::int,
    (r ->> 'rank')::int,
    coalesce((r ->> 'is_winner')::boolean, false),
    v_total,
    v_room.topic_ids,
    v_room.question_count,
    coalesce(p_game_type, 'quiz'),
    case
      when jsonb_typeof(r -> 'stats') = 'object' and length(r ->> 'stats') <= 1000
      then r -> 'stats'
    end
  from jsonb_array_elements(coalesce(p_results, '[]'::jsonb)) as r
  on conflict (match_id, user_id) do update
    set name          = excluded.name,
        score         = excluded.score,
        rank          = excluded.rank,
        is_winner     = excluded.is_winner,
        total_players = excluded.total_players,
        game_type     = excluded.game_type,
        stats         = coalesce(excluded.stats, public.game_results.stats),
        played_at     = now();
end;
$$;

revoke execute on function public.record_game_results(text, uuid, jsonb, text) from public, anon;
grant execute on function public.record_game_results(text, uuid, jsonb, text) to authenticated;

-- Same as 0031, with both sides' stats. Still friends only, and still only the
-- games you both played.
create or replace function public.head_to_head(p_friend uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_out jsonb;
begin
  if p_friend is null or not public.are_friends(v_uid, p_friend) then
    return '[]'::jsonb;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'match_id', me.match_id,
        'game_type', me.game_type,
        'played_at', me.played_at,
        'total_players', me.total_players,
        'mine', jsonb_build_object(
          'score', me.score, 'rank', me.rank, 'is_winner', me.is_winner, 'stats', me.stats
        ),
        'theirs', jsonb_build_object(
          'score', them.score, 'rank', them.rank, 'is_winner', them.is_winner, 'stats', them.stats
        )
      )
      order by me.played_at desc
    ),
    '[]'::jsonb
  )
  into v_out
  from public.game_results me
  join public.game_results them
    on them.match_id = me.match_id
   and them.user_id = p_friend
  where me.user_id = v_uid
    and me.match_id is not null;

  return v_out;
end;
$$;

revoke execute on function public.head_to_head(uuid) from public, anon;
grant execute on function public.head_to_head(uuid) to authenticated;

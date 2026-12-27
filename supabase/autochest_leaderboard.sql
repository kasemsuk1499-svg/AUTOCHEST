-- AUTOCHEST alpha ranking; no access from browser roles.
create table public.autochest_rank_players (
 token_hash text primary key check(token_hash ~ '^[a-f0-9]{64}$'),
 display_name text not null check(char_length(display_name) between 2 and 24),
 last_submit timestamptz not null default now()
);
create table public.autochest_rank_scores (
 token_hash text not null references public.autochest_rank_players(token_hash) on delete cascade,
 board text not null check(board in ('normal','nightmare','adventure','gold','exp')),
 score integer not null check(score between 1 and 10000 and (board not in ('gold','exp') or score<=1000)),
 achieved_at timestamptz not null default now(),
 primary key (token_hash,board)
);
create index autochest_rank_order_idx on public.autochest_rank_scores(board,score desc,achieved_at,token_hash);
alter table public.autochest_rank_players enable row level security;
alter table public.autochest_rank_scores enable row level security;
revoke all on public.autochest_rank_players,public.autochest_rank_scores from public,anon,authenticated;
grant select,insert,update,delete on public.autochest_rank_players,public.autochest_rank_scores to service_role;
create function public.autochest_rank_submit(p_token text,p_name text,p_scores jsonb) returns boolean
language plpgsql security invoker set search_path='' as $$
declare accepted text;
begin
 if p_token !~ '^[a-f0-9]{64}$' or char_length(p_name) not between 2 and 24 then raise exception 'invalid profile'; end if;
 insert into public.autochest_rank_players as p(token_hash,display_name) values(p_token,p_name)
 on conflict(token_hash) do update set display_name=excluded.display_name,last_submit=now()
 where p.last_submit<=now()-interval '5 seconds'
 returning token_hash into accepted;
 if accepted is null then return false; end if;
 insert into public.autochest_rank_scores as s(token_hash,board,score)
 select p_token,key,(value #>> '{}')::integer from jsonb_each(p_scores)
 where key in ('normal','nightmare','adventure','gold','exp') and (value #>> '{}')::integer>0
 on conflict(token_hash,board) do update set score=excluded.score,achieved_at=now()
 where excluded.score>s.score;
 return true;
end;$$;
create function public.autochest_rank_list(p_board text,p_token text default null) returns jsonb
language sql stable security invoker set search_path='' as $$
 with ranked as (
 select row_number() over(order by s.score desc,s.achieved_at,s.token_hash) as rank,
 p.display_name as name,s.score,s.token_hash
 from public.autochest_rank_scores s join public.autochest_rank_players p using(token_hash)
 where s.board=p_board
 )
 select jsonb_build_object('rows',coalesce((select jsonb_agg(jsonb_build_object('rank',rank,'name',name,'score',score) order by rank) from (select * from ranked order by rank limit 100) r),'[]'::jsonb),
 'own',(select jsonb_build_object('rank',rank,'score',score) from ranked where token_hash=p_token));
$$;
revoke all on function public.autochest_rank_submit(text,text,jsonb),public.autochest_rank_list(text,text) from public,anon,authenticated;
grant execute on function public.autochest_rank_submit(text,text,jsonb),public.autochest_rank_list(text,text) to service_role;

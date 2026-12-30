-- Independent of legacy rooms. Only authenticated RPCs access this schema.
begin;
create schema midnight;
revoke all on schema midnight from public, anon, authenticated;
create table midnight.readers(
 id uuid primary key references auth.users on delete cascade,
 nickname text not null default 'Leitor' check(length(trim(nickname)) between 1 and 32),
 bio text not null default '' check(length(bio)<=180)
);
create table midnight.works(
 id uuid primary key default gen_random_uuid(),
 reader uuid not null references midnight.readers on delete cascade,
 title text not null check(length(trim(title)) between 1 and 120),
 author text not null check(length(author)<=100),
 kind text not null check(kind in ('book','manga','comic','light_novel','other')),
 unit text not null check(unit in ('page','chapter','volume')),
 pos int not null default 0 check(pos>=0),
 total int check(total between 1 and 1000000 and pos<=total),
 state text not null default 'Lendo' check(state in ('Lendo','Quero ler','Pausado','Concluído','Abandonado','Relendo')),
 favorite boolean not null default false,
 cycle int not null default 1,
 touched timestamptz not null default now()
);
create index on midnight.works(reader,touched desc);
create table midnight.entries(
 reader uuid not null references midnight.readers on delete cascade,
 request_id uuid not null,
 work uuid not null references midnight.works on delete cascade,
 cycle int not null, pos int not null, minutes int not null check(minutes between 1 and 600),
 day date not null, recorded timestamptz not null default now(),
 xp int not null, points int not null,
 primary key(reader, request_id), unique(work,cycle,pos)
);
create index on midnight.entries(reader,day);
create table midnight.clubs(
 id uuid primary key default gen_random_uuid(),
 creator uuid not null references midnight.readers on delete cascade,
 title text not null check(length(trim(title)) between 1 and 60),
 mode text not null check(mode in ('Competitivo','Cooperativo','Híbrido')),
 goal int not null check(goal between 10 and 10000),
 invite uuid unique, expires timestamptz, capacity int not null check(capacity in(2,12))
);
create table midnight.members(
 club uuid references midnight.clubs on delete cascade, reader uuid references midnight.readers on delete cascade,
 joined timestamptz not null default clock_timestamp(), primary key(club,reader)
);
create index on midnight.members(reader);
-- Sharing is scoped to a single membership and revoked on departure.
create table midnight.interests(
 club uuid not null,reader uuid not null,work uuid references midnight.works on delete cascade,
 aim text not null check(aim in ('Conversar','Ler em companhia','Trocar indicações')),
 foreign key(club,reader) references midnight.members on delete cascade,
 primary key(club,reader,work)
);
alter table midnight.interests enable row level security;
create table midnight.rounds(
 club uuid references midnight.clubs on delete cascade, monday date not null,
 choices text[] not null, approved uuid[] not null default '{}',
 prize text, starts timestamptz, primary key(club,monday)
);
-- Preserve closed results before any membership changes.
create table midnight.results(
 club uuid references midnight.clubs on delete cascade, monday date not null,
 winners text not null, prize text, primary key(club,monday)
);
alter table midnight.results enable row level security;
create table midnight.messages(
 id uuid primary key default gen_random_uuid(), club uuid not null references midnight.clubs on delete cascade,
 reader uuid not null references midnight.readers on delete cascade, sent timestamptz default clock_timestamp(),
 spoiler boolean not null default false, body text not null check(length(trim(body)) between 1 and 500)
);
create index on midnight.messages(club,sent desc);
revoke all on all tables in schema midnight from public, anon, authenticated;
alter table midnight.readers enable row level security;
alter table midnight.works enable row level security;
alter table midnight.entries enable row level security;
alter table midnight.clubs enable row level security;
alter table midnight.members enable row level security;
alter table midnight.rounds enable row level security;
alter table midnight.messages enable row level security;

-- No direct grants. All projections are scoped by the authenticated reader.
create function public.reader_space(action text default 'load', payload jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = pg_catalog, midnight, pg_temp as $$
declare
 me uuid:=auth.uid(); today date:=(now() at time zone 'America/Recife')::date;
 mon date:=date_trunc('week',today::timestamp)::date;
 wid uuid; cid uuid; w midnight.works; c midnight.clubs; r midnight.rounds;
 mins int; prev int; delta int; bonus int:=0; choices text[]; token uuid; result jsonb;
begin
 if me is null then raise exception 'Sessão necessária'; end if;
 insert into midnight.readers(id) values(me) on conflict do nothing;
 perform 1 from midnight.readers where id=me for update;
 if action='profile' then
   update midnight.readers set nickname=trim(payload->>'nickname'),bio=trim(payload->>'bio') where id=me;
 elsif action='book' then
   insert into midnight.works(reader,title,author,kind,unit,total,state,pos)
   values(me,trim(payload->>'title'),trim(payload->>'author'),payload->>'kind',payload->>'unit',
    nullif(payload->>'total','')::int,payload->>'state',coalesce(nullif(payload->>'pos','')::int,0));
 elsif action in ('read','status','favorite') then
   wid:=(payload->>'id')::uuid;
   select * into strict w from midnight.works where id=wid and reader=me for update;
   if action='favorite' then
     if not w.favorite and (select count(*) from midnight.works where reader=me and favorite)>=5
       then raise exception 'Escolha até cinco favoritos'; end if;
     update midnight.works set favorite=not favorite where id=wid;
   elsif action='status' then
     if payload->>'state'='Relendo' and w.state<>'Concluído' then raise exception 'Conclua a obra antes de reler'; end if;
     update midnight.works set state=payload->>'state',touched=clock_timestamp(),
       cycle=cycle+case when payload->>'state'='Relendo' then 1 else 0 end,
       pos=case when payload->>'state'='Relendo' then 0 else pos end where id=wid;
   elsif not exists(select from midnight.entries where reader=me and request_id=(payload->>'request')::uuid) then
     if (payload->>'pos')::int<=w.pos or (payload->>'cycle')::int is distinct from w.cycle or
        (payload->>'from')::int is distinct from w.pos then raise exception 'Confira a posição atual e avance a leitura'; end if;
     mins:=(payload->>'minutes')::int;
     select coalesce(sum(minutes),0) into prev from midnight.entries where reader=me and day=today;
     if prev+mins>1440 then raise exception 'Limite de tempo diário excedido'; end if;
     delta:=10*(least(prev+mins,90)/10-least(prev,90)/10);
     if prev<15 and prev+mins>=15 then bonus:=15; end if;
     if prev<10 and prev+mins>=10 and
       (select count(*) from (select day from midnight.entries where reader=me and day>=mon and day<today group by day having sum(minutes)>=10) a)=4
       then bonus:=bonus+40; end if;
     update midnight.works set pos=(payload->>'pos')::int,touched=clock_timestamp(),
       state=case when (payload->>'pos')::int=total then 'Concluído' when cycle>1 then 'Relendo' else 'Lendo' end where id=wid;
     insert into midnight.entries(reader,request_id,work,cycle,pos,minutes,day,xp,points,recorded)
       values(me,(payload->>'request')::uuid,wid,w.cycle,(payload->>'pos')::int,mins,today,delta+bonus,delta,clock_timestamp());
   end if;
 elsif action='create' then
   insert into midnight.clubs(creator,title,mode,goal,capacity)
   values(me,trim(payload->>'title'),payload->>'mode',(payload->>'goal')::int,(payload->>'capacity')::int) returning id into cid;
   insert into midnight.members(club,reader) values(cid,me);
 elsif action='join' then
   select * into strict c from midnight.clubs where invite=(payload->>'code')::uuid and expires>clock_timestamp() for update;
   if exists(select from midnight.members where reader=me and club=c.id) then raise exception 'Você já participa desta sala'; end if;
   if (select count(*) from midnight.members where club=c.id)>=c.capacity or exists(select from midnight.rounds where club=c.id and monday=mon)
     then raise exception 'Sala cheia ou com acordo em andamento'; end if;
   perform midnight.close_rounds(c.id,mon);
   insert into midnight.members(club,reader) values(c.id,me);
   update midnight.clubs set invite=null where id=c.id;
 elsif action in ('invite','leave','propose','agree','decline','message','share','unshare') then
   cid:=(payload->>'club')::uuid;
   select * into strict c from midnight.clubs where id=cid and exists(select from midnight.members where reader=me and club=cid) for update;
   select * into r from midnight.rounds where club=cid and monday=mon;
   perform midnight.close_rounds(cid,mon);
   if action='leave' then
     if c.creator=me then raise exception 'O criador precisa permanecer na sala'; end if;
     delete from midnight.members where club=cid and reader=me;
     delete from midnight.rounds where club=cid and monday=mon;
   elsif action='unshare' then
     delete from midnight.interests where reader=me and club=cid;
   elsif action='share' then
     if jsonb_typeof(payload->'works') is distinct from 'array' or jsonb_array_length(payload->'works') not between 1 and 5 then raise exception 'Escolha de uma a cinco obras'; end if;
     delete from midnight.interests where reader=me and club=cid;
     insert into midnight.interests(club,reader,work,aim)
     select cid,me,b.id,payload->>'aim' from midnight.works b where b.reader=me
       and b.id in (select value::uuid from jsonb_array_elements_text(payload->'works'))
       and length(trim(b.author))>0;
     if (select count(*) from midnight.interests where reader=me and club=cid)<>jsonb_array_length(payload->'works')
       then raise exception 'Escolha apenas obras suas com autor informado'; end if;
   elsif action='message' then
     if exists(select from midnight.messages where reader=me and sent>clock_timestamp()-interval '2 seconds') then raise exception 'Aguarde dois segundos'; end if;
     insert into midnight.messages(club,reader,body,spoiler) values(cid,me,trim(payload->>'body'),coalesce(payload->>'spoiler'='on',false));
   elsif action='invite' then
     if me<>c.creator or r.club is not null or (select count(*) from midnight.members where club=cid)>=c.capacity then raise exception 'Convite indisponível'; end if;
     token:=gen_random_uuid();
     update midnight.clubs set invite=token,expires=clock_timestamp()+interval '24 hours' where id=cid;
   elsif action='propose' then
     if me<>c.creator or (select count(*) from midnight.members where club=cid)<2 then raise exception 'Convide alguém primeiro'; end if;
     if jsonb_typeof(payload->'choices') is distinct from 'array' then raise exception 'Cartas inválidas'; end if;
     select array_agg(distinct trim(v)) into choices from jsonb_array_elements_text(payload->'choices') v where length(trim(v)) between 1 and 110;
     if coalesce(cardinality(choices),0) not between 2 and 6 or cardinality(choices)<>jsonb_array_length(payload->'choices') then raise exception 'Escolha de duas a seis cartas'; end if;
     insert into midnight.rounds(club,monday,choices,approved) values(cid,mon,choices,array[me]);
     update midnight.clubs set invite=null where id=cid;
   else
     if r.club is null or r.starts is not null or r.choices is distinct from array(select jsonb_array_elements_text(payload->'choices')) then raise exception 'Recarregue o acordo'; end if;
     if action='decline' then delete from midnight.rounds where club=cid and monday=mon;
     elsif not(me=any(r.approved)) then
       r.approved:=array_append(r.approved,me);
       if cardinality(r.approved)=(select count(*) from midnight.members where club=cid) then
         r.starts:=clock_timestamp();r.prize:=r.choices[1+floor(random()*cardinality(r.choices))::int];
       end if;
       update midnight.rounds set approved=r.approved,starts=r.starts,prize=r.prize where club=cid and monday=mon;
     end if;
   end if;
 elsif action<>'load' then raise exception 'Ação desconhecida';
 end if;
 perform midnight.close_rounds(m.club,mon) from midnight.members m where m.reader=me order by m.club;
 select jsonb_build_object('nickname',nickname,'bio',bio,'today',today,'week',mon,'token',token,
 'xp',(select coalesce(sum(xp),0) from midnight.entries where reader=me),
 'minutes',(select coalesce(sum(minutes),0) from midnight.entries where reader=me and day=today),
 'books',coalesce((select jsonb_agg(to_jsonb(b)-'reader' order by touched desc) from midnight.works b where reader=me),'[]'),
 'history',coalesce((select jsonb_agg(h order by recorded desc) from (select e.day,e.pos,e.xp,e.minutes,e.recorded,b.title,b.unit from midnight.entries e join midnight.works b on b.id=e.work where e.reader=me order by recorded desc limit 40) h),'[]'),
 'clubs',coalesce((select jsonb_agg(midnight.club_view(m.club,me,mon) order by joined desc) from midnight.members m where reader=me),'[]'))
 into result from midnight.readers where id=me;
 return result;
end $$;
revoke all on function public.reader_space(text,jsonb) from public, anon;
grant execute on function public.reader_space(text,jsonb) to authenticated;

create function midnight.scores(cid uuid, viewer uuid, mon date)
returns table(name text, mine boolean, score bigint)
language sql stable set search_path=pg_catalog,midnight,pg_temp as $$
 select p.nickname,m.reader=viewer,
 case when a.club is not null and a.starts is null then 0 else coalesce(sum(e.points),0) end
 from midnight.members m join midnight.readers p on p.id=m.reader
 left join midnight.rounds a on a.club=cid and a.monday=mon
 left join midnight.entries e on e.reader=m.reader and e.day>=mon and e.day<mon+7
 and e.recorded>=greatest(m.joined,a.starts)
 where m.club=cid and (m.joined at time zone 'America/Recife')::date<mon+7
 group by p.id,m.reader,a.club,a.starts order by 3 desc,1
$$;
create function midnight.close_rounds(cid uuid,mon date)
returns void language sql set search_path=pg_catalog,midnight,pg_temp as $$
 insert into midnight.results(club,monday,winners,prize)
 select cid,a.monday,
 case when s.best=0 then 'Sem pontuação'
 when c.mode='Cooperativo' then case when s.total>=c.goal then 'Meta coletiva atingida' else 'Meta não atingida' end
 else s.names end,
 case when s.total>=case when c.mode='Competitivo' then 1 else c.goal end then a.prize end
 from midnight.rounds a join midnight.clubs c on c.id=a.club
 cross join lateral (
  select max(score) best,sum(score) total,string_agg(name,', ' order by name) filter(where score=top_score) as names
  from (select name,score,max(score) over() top_score from midnight.scores(cid,c.creator,a.monday)) ranked
 ) s
 where a.club=cid and a.monday<mon and a.starts is not null
 and not exists(select from midnight.results h where h.club=cid and h.monday=a.monday)
 on conflict do nothing
$$;
create function midnight.club_view(cid uuid, viewer uuid, mon date)
returns jsonb language sql stable set search_path=pg_catalog,midnight,pg_temp as $$
 select jsonb_build_object('id',c.id,'title',c.title,'owner',c.creator=viewer,'goal',c.goal,'mode',c.mode,'capacity',c.capacity,
 'members',(select jsonb_agg(s) from midnight.scores(cid,viewer,mon) s),
 'agreement',(select jsonb_build_object('choices',choices,'accepted',viewer=any(approved),'count',cardinality(approved),'active',starts is not null)
    from midnight.rounds where club=cid and monday=mon),
 'shared',coalesce((select jsonb_agg(jsonb_build_object('work',work,'aim',aim)) from midnight.interests where reader=viewer and club=cid),'[]'),
 'matches',coalesce((select jsonb_agg(s) from (
   select distinct p.nickname,x.title,x.author,i.aim
   from midnight.interests i join midnight.works x on x.id=i.work
   join midnight.interests j on i.club=j.club and i.aim=j.aim and j.reader<>viewer
   join midnight.works y on j.work=y.id and lower(y.title)=lower(x.title) and lower(x.author)=lower(y.author) and x.kind=y.kind
   join midnight.readers p on p.id=j.reader
   where i.club=cid and i.reader=viewer) s),'[]'),
 'messages',coalesce((select jsonb_agg(q order by sent) from (select p.nickname,b.body,b.sent,b.spoiler from midnight.messages b
 join midnight.readers p on p.id=b.reader where b.club=cid and sent>=m.joined order by sent desc limit 30) q),'[]'),
 'vault',coalesce((select jsonb_agg(v order by monday desc) from (
 select a.monday,z.prize,z.winners from midnight.rounds a join midnight.results z using(club,monday)
 where a.club=cid and a.monday<mon and a.starts>=m.joined order by a.monday desc limit 12) v),'[]'))
 from midnight.clubs c join midnight.members m on m.club=c.id and m.reader=viewer where c.id=cid
$$;
revoke all on all functions in schema midnight from public,anon,authenticated;
notify pgrst,'reload schema';
commit;

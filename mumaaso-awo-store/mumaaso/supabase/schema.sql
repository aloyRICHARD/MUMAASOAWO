-- MUMAASO-AWO schema for Supabase (Postgres). Run in the Supabase SQL editor, then run seed.sql.
create table if not exists public.products(
  slug text primary key, name text not null, price int not null check(price>=0), stock int not null default 0 check(stock>=0),
  gender text, colour text, hex text, sizes text[] not null, images text[] not null, tag text, description text, details text[]);
create sequence if not exists public.order_seq start 1000;
create table if not exists public.orders(
  id text primary key, user_id uuid references auth.users(id) on delete set null, token text not null default replace(gen_random_uuid()::text,'-',''),
  status text not null default 'pending_payment' check(status in('pending_payment','paid_simulated','paid','cancelled','failed')),
  subtotal int not null, discount int not null, delivery int not null, total int not null,
  name text not null, phone text not null, email text not null, address text not null,
  provider text not null check(provider in('mtn','airtel')), coupon text not null default '', created_at timestamptz not null default now());
create table if not exists public.order_items(
  order_id text not null references public.orders(id) on delete cascade, slug text not null references public.products(slug),
  size text not null, qty int not null check(qty between 1 and 10), unit_price int not null);
create table if not exists public.admins(user_id uuid primary key);   -- add your admin's auth user id here
create table if not exists public.app_settings(key text primary key, value text not null);
insert into public.app_settings values('env','dev') on conflict do nothing;  -- SET TO 'prod' BEFORE LAUNCH

alter table public.products enable row level security; alter table public.orders enable row level security;
alter table public.order_items enable row level security; alter table public.admins enable row level security;
alter table public.app_settings enable row level security;
revoke all on public.products,public.orders,public.order_items,public.admins,public.app_settings from anon,authenticated;
grant select on public.products to anon,authenticated;
grant select on public.orders,public.order_items to authenticated;
grant update(stock,price) on public.products to authenticated;

create or replace function public.is_admin() returns boolean language sql security definer set search_path=public stable as
$$ select exists(select 1 from public.admins where user_id=auth.uid()) $$;
revoke all on function public.is_admin() from public; grant execute on function public.is_admin() to anon,authenticated;

drop policy if exists p_read on public.products; create policy p_read on public.products for select to anon,authenticated using(true);
drop policy if exists p_admin on public.products; create policy p_admin on public.products for update to authenticated using(public.is_admin()) with check(public.is_admin());
drop policy if exists o_admin on public.orders; create policy o_admin on public.orders for select to authenticated using(public.is_admin());
drop policy if exists i_admin on public.order_items; create policy i_admin on public.order_items for select to authenticated using(public.is_admin());
drop policy if exists o_own on public.orders; create policy o_own on public.orders for select to authenticated using(user_id=auth.uid());
-- No insert/update/delete policies on orders: customers can only act through the functions below.

create or replace function public.create_order(p jsonb) returns jsonb language plpgsql security definer set search_path=public as $$
declare l jsonb; pr public.products; sub int:=0; disc int:=0; fee int:=0; oid text; tok text; code text; n int;
begin
  if jsonb_typeof(p->'lines')<>'array' or jsonb_array_length(p->'lines') not between 1 and 30 then raise exception 'invalid_lines'; end if;
  if char_length(coalesce(p->>'name',''))<2 or char_length(p->>'name')>80 then raise exception 'invalid_name'; end if;
  if replace(coalesce(p->>'phone',''),' ','') !~ '^(\+256|0)(7[0-9]{8}|39[0-9]{7})$' then raise exception 'invalid_phone'; end if;
  if coalesce(p->>'email','') !~ '^\S+@\S+\.\S+$' or char_length(p->>'email')>120 then raise exception 'invalid_email'; end if;
  if char_length(coalesce(p->>'address',''))<4 or char_length(p->>'address')>300 then raise exception 'invalid_address'; end if;
  if p->>'provider' not in('mtn','airtel') then raise exception 'invalid_provider'; end if;
  oid:='MA-'||extract(year from now())::int||'-'||nextval('public.order_seq'); 
  insert into public.orders(id,user_id,subtotal,discount,delivery,total,name,phone,email,address,provider) values(oid,auth.uid(),0,0,0,0,p->>'name',p->>'phone',p->>'email',p->>'address',p->>'provider');
  for l in select * from jsonb_array_elements(p->'lines') loop
    n:=(l->>'qty')::int; if n is null or n not between 1 and 10 then raise exception 'invalid_qty'; end if;
    select * into pr from public.products where slug=l->>'slug' for update;
    if not found then raise exception 'unknown_product'; end if;
    if not (l->>'size' = any(pr.sizes)) then raise exception 'invalid_size'; end if;
    if pr.stock<n then raise exception 'out_of_stock:%',pr.name; end if;
    update public.products set stock=stock-n where slug=pr.slug;
    insert into public.order_items values(oid,pr.slug,l->>'size',n,pr.price); sub:=sub+pr.price*n;
  end loop;
  code:=upper(trim(coalesce(p->>'coupon',''))); if code='WELCOME10' then disc:=sub*10/100; else code:=''; end if;
  if sub-disc<200000 then fee:=10000; end if;
  update public.orders set subtotal=sub,discount=disc,delivery=fee,total=sub-disc+fee,coupon=code where id=oid returning token into tok;
  return jsonb_build_object('id',oid,'token',tok,'status','pending_payment','subtotal',sub,'discount',disc,'delivery',fee,'total',sub-disc+fee);
end $$;

create or replace function public.get_order(p_id text,p_token text) returns jsonb language plpgsql security definer set search_path=public stable as $$
declare o public.orders; begin
  select * into o from public.orders where id=p_id and token=p_token; if not found then raise exception 'order_not_found'; end if;
  return to_jsonb(o)-'token'||jsonb_build_object('items',(select coalesce(jsonb_agg(jsonb_build_object('slug',slug,'size',size,'qty',qty,'unit_price',unit_price)),'[]') from public.order_items where order_id=p_id));
end $$;

create or replace function public.cancel_order(p_id text,p_token text) returns jsonb language plpgsql security definer set search_path=public as $$
declare o public.orders; i record; begin
  select * into o from public.orders where id=p_id and token=p_token for update; if not found then raise exception 'order_not_found'; end if;
  if o.status<>'pending_payment' then raise exception 'order_is_%',o.status; end if;
  for i in select slug,qty from public.order_items where order_id=p_id loop update public.products set stock=stock+i.qty where slug=i.slug; end loop;
  update public.orders set status='cancelled' where id=p_id; return jsonb_build_object('id',p_id,'status','cancelled');
end $$;

-- DEV ONLY: refuses to run unless app_settings.env='dev'. Sets paid_simulated, never paid.
create or replace function public.simulate_payment(p_id text,p_token text) returns jsonb language plpgsql security definer set search_path=public as $$
declare o public.orders; begin
  if (select value from public.app_settings where key='env')<>'dev' then raise exception 'not_available'; end if;
  select * into o from public.orders where id=p_id and token=p_token for update; if not found then raise exception 'order_not_found'; end if;
  if o.status<>'pending_payment' then raise exception 'order_is_%',o.status; end if;
  update public.orders set status='paid_simulated' where id=p_id; return jsonb_build_object('id',p_id,'status','paid_simulated');
end $$;

revoke all on function public.create_order(jsonb),public.get_order(text,text),public.cancel_order(text,text),public.simulate_payment(text,text) from public;
grant execute on function public.create_order(jsonb),public.get_order(text,text),public.cancel_order(text,text),public.simulate_payment(text,text) to anon,authenticated;

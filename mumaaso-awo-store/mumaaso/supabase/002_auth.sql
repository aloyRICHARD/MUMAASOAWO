-- Run once on an existing project (new projects get this from schema.sql).
alter table public.orders add column if not exists user_id uuid references auth.users(id) on delete set null;
drop policy if exists o_own on public.orders; create policy o_own on public.orders for select to authenticated using(user_id=auth.uid());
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

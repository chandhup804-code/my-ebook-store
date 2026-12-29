alter table public.store_settings
  add column upi_id text not null default '',
  add column upi_payee_name text not null default '';

alter table public.orders add column payment_reference text;
create unique index orders_payment_reference_key on public.orders (payment_reference) where payment_reference is not null;
alter table public.orders drop constraint orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'awaiting_verification', 'paid', 'rejected', 'refunded', 'failed'));
create index orders_status_idx on public.orders (status, created_at desc);

create or replace function public.confirm_order(_order_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare changed uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only admins can confirm payments';
  end if;
  update public.orders set status = 'paid', paid_at = now()
    where id = _order_id and status in ('pending', 'awaiting_verification', 'rejected')
    returning id into changed;
  if changed is null then return false; end if;
  update public.ebooks set sales_count = sales_count + 1
    where id in (select ebook_id from public.order_items where order_id = _order_id);
  return true;
end $$;
revoke execute on function public.confirm_order(uuid) from public, anon;
grant execute on function public.confirm_order(uuid) to authenticated, service_role;

create or replace function public.refund_order(_order_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
declare changed uuid;
begin
  if not public.has_role(auth.uid(), 'admin') then
    raise exception 'Only admins can refund orders';
  end if;
  update public.orders set status = 'refunded', refunded_at = now()
    where id = _order_id and status = 'paid'
    returning id into changed;
  if changed is null then return false; end if;
  update public.ebooks set sales_count = greatest(sales_count - 1, 0)
    where id in (select ebook_id from public.order_items where order_id = _order_id);
  return true;
end $$;
revoke execute on function public.refund_order(uuid) from public, anon;
grant execute on function public.refund_order(uuid) to authenticated, service_role;
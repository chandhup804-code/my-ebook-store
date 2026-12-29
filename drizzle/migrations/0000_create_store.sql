create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  role public.app_role not null,
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

create policy "Users read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));

-- store settings
create table public.store_settings (
  id boolean primary key default true check (id),
  store_name text not null default 'My Ebook Store',
  tagline text not null default 'Practical ebooks for students, job seekers and small businesses in India.',
  whatsapp_number text not null default '',
  support_email text not null default '',
  updated_at timestamptz not null default now()
);
grant select on public.store_settings to anon, authenticated;
grant update on public.store_settings to authenticated;
grant all on public.store_settings to service_role;
alter table public.store_settings enable row level security;
create policy "Anyone reads settings" on public.store_settings for select to anon, authenticated using (true);
create policy "Admins update settings" on public.store_settings for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
insert into public.store_settings (id) values (true);

-- ebooks
create table public.ebooks (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  author text not null default '',
  description text not null default '',
  category text not null default 'General',
  price_inr integer not null check (price_inr >= 0),
  discount_percent integer not null default 0 check (discount_percent between 0 and 90),
  cover_url text,
  pdf_path text,
  sample_path text,
  is_demo boolean not null default false,
  is_featured boolean not null default false,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sales_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ebooks_status_idx on public.ebooks (status, created_at desc);
create index ebooks_category_idx on public.ebooks (category);
grant select on public.ebooks to anon;
grant select, insert, update, delete on public.ebooks to authenticated;
grant all on public.ebooks to service_role;
alter table public.ebooks enable row level security;
create policy "Public reads published ebooks" on public.ebooks for select to anon using (status = 'published');
create policy "Signed-in reads published, admins all" on public.ebooks for select to authenticated
  using (status = 'published' or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert ebooks" on public.ebooks for insert to authenticated
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update ebooks" on public.ebooks for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete ebooks" on public.ebooks for delete to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')));

-- orders
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  email text,
  status text not null default 'pending' check (status in ('pending', 'paid', 'refunded', 'failed')),
  total_inr integer not null check (total_inr >= 0),
  razorpay_order_id text unique,
  razorpay_payment_id text,
  campaign_code text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  refunded_at timestamptz
);
create index orders_user_idx on public.orders (user_id, created_at desc);
create index orders_paid_at_idx on public.orders (paid_at);
grant select, update on public.orders to authenticated;
grant all on public.orders to service_role;
alter table public.orders enable row level security;
create policy "Owners and admins read orders" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update orders" on public.orders for update to authenticated
  using ((select public.has_role((select auth.uid()), 'admin')))
  with check ((select public.has_role((select auth.uid()), 'admin')));

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  ebook_id uuid references public.ebooks(id) on delete set null,
  title text not null,
  price_inr integer not null check (price_inr >= 0)
);
create index order_items_order_idx on public.order_items (order_id);
create index order_items_ebook_idx on public.order_items (ebook_id);
grant select on public.order_items to authenticated;
grant all on public.order_items to service_role;
alter table public.order_items enable row level security;
create policy "Owners and admins read order items" on public.order_items for select to authenticated
  using (order_id in (select id from public.orders where user_id = (select auth.uid()))
    or (select public.has_role((select auth.uid()), 'admin')));

-- reviews (genuine buyers only)
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  ebook_id uuid not null references public.ebooks(id) on delete cascade,
  user_id uuid not null,
  display_name text not null,
  rating integer not null check (rating between 1 and 5),
  body text not null check (char_length(body) between 1 and 1500),
  created_at timestamptz not null default now(),
  unique (ebook_id, user_id)
);
create index reviews_created_idx on public.reviews (created_at desc);
grant select on public.reviews to anon;
grant select, insert, delete on public.reviews to authenticated;
grant all on public.reviews to service_role;
alter table public.reviews enable row level security;
create policy "Public reads reviews" on public.reviews for select to anon using (true);
create policy "Signed-in reads reviews" on public.reviews for select to authenticated using (true);
create policy "Buyers write reviews" on public.reviews for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
    where oi.ebook_id = reviews.ebook_id and o.user_id = (select auth.uid()) and o.status = 'paid'));
create policy "Owners and admins delete reviews" on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

-- ebook creation workspace
create table public.ebook_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  topic text not null default '',
  audience text not null default '',
  outline text not null default '',
  draft text not null default '',
  review_notes text not null default '',
  cover_url text,
  stage text not null default 'idea' check (stage in ('idea', 'outline', 'draft', 'review', 'cover', 'approved')),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.ebook_projects to authenticated;
grant all on public.ebook_projects to service_role;
alter table public.ebook_projects enable row level security;
create policy "Admins read projects" on public.ebook_projects for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert projects" on public.ebook_projects for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update projects" on public.ebook_projects for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete projects" on public.ebook_projects for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- campaigns
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel text not null,
  ebook_id uuid references public.ebooks(id) on delete set null,
  code text not null unique,
  ad_spend_inr integer not null default 0 check (ad_spend_inr >= 0),
  created_at timestamptz not null default now()
);
create index campaigns_ebook_idx on public.campaigns (ebook_id);
grant select, insert, update, delete on public.campaigns to authenticated;
grant all on public.campaigns to service_role;
alter table public.campaigns enable row level security;
create policy "Admins read campaigns" on public.campaigns for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins insert campaigns" on public.campaigns for insert to authenticated with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update campaigns" on public.campaigns for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete campaigns" on public.campaigns for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- visit tracking
create table public.page_events (
  id bigint generated always as identity primary key,
  event_type text not null check (event_type in ('visit', 'product_view')),
  ebook_id uuid references public.ebooks(id) on delete cascade,
  source text not null default 'direct' check (char_length(source) <= 60),
  campaign_code text check (campaign_code is null or char_length(campaign_code) <= 60),
  session_id text not null check (char_length(session_id) between 8 and 64),
  created_at timestamptz not null default now()
);
create index page_events_created_idx on public.page_events (created_at);
create index page_events_ebook_idx on public.page_events (ebook_id);
grant insert on public.page_events to anon;
grant select, insert on public.page_events to authenticated;
grant all on public.page_events to service_role;
alter table public.page_events enable row level security;
create policy "Anyone records a visit" on public.page_events for insert to anon, authenticated with check (true);
create policy "Admins read visits" on public.page_events for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- support messages
create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) between 3 and 255),
  message text not null check (char_length(message) between 1 and 3000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);
create index support_messages_created_idx on public.support_messages (created_at desc);
grant insert on public.support_messages to anon;
grant select, insert, update, delete on public.support_messages to authenticated;
grant all on public.support_messages to service_role;
alter table public.support_messages enable row level security;
create policy "Anyone sends a support message" on public.support_messages for insert to anon, authenticated with check (status = 'open');
create policy "Admins read support" on public.support_messages for select to authenticated using ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins update support" on public.support_messages for update to authenticated using ((select public.has_role((select auth.uid()), 'admin'))) with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete support" on public.support_messages for delete to authenticated using ((select public.has_role((select auth.uid()), 'admin')));

-- admin statistics (runs as the caller; row rules decide what it can see)
create or replace function public.admin_stats(_days integer default 30)
returns jsonb language sql stable security invoker set search_path = public as $$
  with ev as (select * from public.page_events where created_at >= now() - make_interval(days => _days)),
       po as (select * from public.orders where status in ('paid', 'refunded') and paid_at >= now() - make_interval(days => _days))
  select jsonb_build_object(
    'visitors', (select count(distinct session_id) from ev where event_type = 'visit'),
    'product_views', (select count(*) from ev where event_type = 'product_view'),
    'purchases', (select count(*) from po),
    'revenue', (select coalesce(sum(total_inr), 0) from po),
    'refunds', (select coalesce(sum(total_inr), 0) from po where status = 'refunded'),
    'ad_spend', (select coalesce(sum(ad_spend_inr), 0) from public.campaigns),
    'daily', (select coalesce(jsonb_agg(jsonb_build_object('day', d, 'revenue', r, 'orders', c) order by d), '[]'::jsonb)
              from (select (paid_at at time zone 'Asia/Kolkata')::date as d, sum(total_inr) as r, count(*) as c from po group by 1) x),
    'bestsellers', (select coalesce(jsonb_agg(jsonb_build_object('title', title, 'sales', n, 'revenue', r) order by n desc), '[]'::jsonb)
              from (select oi.title, count(*) as n, sum(oi.price_inr) as r from public.order_items oi join po on po.id = oi.order_id group by oi.title order by n desc limit 5) x),
    'sources', (select coalesce(jsonb_agg(jsonb_build_object('source', s, 'visitors', n) order by n desc), '[]'::jsonb)
              from (select source as s, count(distinct session_id) as n from ev where event_type = 'visit' group by 1 order by n desc limit 8) x)
  )
$$;
revoke execute on function public.admin_stats(integer) from public, anon;
grant execute on function public.admin_stats(integer) to authenticated, service_role;

-- storage rules
create policy "Public reads covers and samples" on storage.objects for select to anon using (bucket_id = 'ebook-public');
create policy "Signed-in reads covers, admins read files" on storage.objects for select to authenticated
  using (bucket_id = 'ebook-public' or (bucket_id = 'ebook-files' and (select public.has_role((select auth.uid()), 'admin'))));
create policy "Admins upload store files" on storage.objects for insert to authenticated
  with check (bucket_id in ('ebook-public', 'ebook-files') and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins replace store files" on storage.objects for update to authenticated
  using (bucket_id in ('ebook-public', 'ebook-files') and (select public.has_role((select auth.uid()), 'admin')))
  with check (bucket_id in ('ebook-public', 'ebook-files') and (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete store files" on storage.objects for delete to authenticated
  using (bucket_id in ('ebook-public', 'ebook-files') and (select public.has_role((select auth.uid()), 'admin')));

-- first admin: the project owner
insert into public.user_roles (user_id, role) values ('077c4640-8362-4e79-9a69-b45189e6ad65', 'admin')
on conflict (user_id, role) do nothing;

-- demo listings
insert into public.ebooks (slug, title, author, description, category, price_inr, cover_url, is_demo, is_featured, status) values
('student-study-planner', 'Student Study Planner Ebook', 'My Ebook Store',
 'A demo listing. Replace it with your own ebook. A printable planner with weekly timetables, exam countdown sheets and revision trackers to help students organise their study time.',
 'Students', 199, '/__l5e/assets-v1/220edacc-0704-4cef-b860-df30663ab549/cover-planner.jpg', true, true, 'published'),
('job-interview-preparation', 'Job Interview Preparation Ebook', 'My Ebook Store',
 'A demo listing. Replace it with your own ebook. Common interview questions, answer frameworks, a resume checklist and a day-before preparation plan for freshers and job switchers.',
 'Careers', 299, '/__l5e/assets-v1/5046051c-bec1-4231-8597-534216c838a9/cover-interview.jpg', true, true, 'published'),
('small-business-marketing-workbook', 'Small Business Marketing Workbook', 'My Ebook Store',
 'A demo listing. Replace it with your own ebook. Fill-in worksheets for finding your customer, writing offers, planning WhatsApp and Instagram posts and tracking what works.',
 'Business', 499, '/__l5e/assets-v1/f567de0c-bd3a-4b00-9fb9-820db0480957/cover-marketing.jpg', true, true, 'published');
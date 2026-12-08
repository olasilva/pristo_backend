-- Run in Supabase: SQL Editor > New query
create extension if not exists pgcrypto;
create table if not exists listings(
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('land','house','vehicle')),
  location text not null,
  price numeric not null,
  specs text default '',
  description text default '',
  image_url text default '',
  featured boolean default false,
  published boolean default true,
  created_at timestamptz default now());
create table if not exists inquiries(
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references listings(id) on delete set null,
  name text not null, phone text not null, email text, message text not null,
  created_at timestamptz default now());
-- The API uses the service-role key; block direct public access
alter table listings enable row level security;
alter table inquiries enable row level security;

grant usage on schema public to service_role;
grant select, insert, update, delete on table public.listings to service_role;
grant select, insert on table public.inquiries to service_role;

insert into listings(title,category,location,price,specs,image_url,featured)
select seed.title,seed.category,seed.location,seed.price,seed.specs,seed.image_url,seed.featured
from (values
  ('600 sqm residential plot','land','Lekki, Lagos',45000000,'600 sqm, C of O, dry land','https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',true),
  ('4-bedroom detached duplex','house','Maitama, Abuja',280000000,'4 beds, 5 baths, BQ, 2 car garage','https://images.unsplash.com/photo-1564013799919-ab600027ffc6?w=800',true),
  ('Toyota Camry Hybrid 2023','vehicle','Port Harcourt',38500000,'Hybrid, 2023, 12,000 km, automatic','https://images.unsplash.com/photo-1621007947382-bb3c3994e3fb?w=800',true),
  ('Tesla Model 3 Long Range','vehicle','Abuja',62000000,'Electric, 2022, 530 km range','https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800',false),
  ('Serviced 3-bedroom apartment','house','Wuse 2, Abuja',150000000,'3 beds, 24h power, gym, pool','https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?w=800',false),
  ('1,000 sqm commercial land','land','Port Harcourt',90000000,'1,000 sqm, Governor''s consent','https://images.unsplash.com/photo-1473448912268-2022ce9509d8?w=800',false)
) as seed(title,category,location,price,specs,image_url,featured)
where not exists (
  select 1 from listings existing
  where existing.title=seed.title
    and existing.category=seed.category
    and existing.location=seed.location
);

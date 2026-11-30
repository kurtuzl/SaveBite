-- SaveBite – Supabase (PostgreSQL) schema for CLOUD sharing mode.
-- Run this in Supabase Dashboard → SQL Editor → New query → Run.

create table if not exists public.shared_posts (
  id               bigint generated always as identity primary key,
  owner_uid        text not null,
  owner_name       text not null,
  title            text not null,
  description      text,
  category         text not null default 'Other',
  quantity         text,
  expiry_date      date,
  pickup_location  text not null,
  contact          text,
  image_uri        text,
  status           text not null default 'available'
                   check (status in ('available', 'reserved', 'completed')),
  claimed_by_uid   text,
  claimed_by_name  text,
  pantry_item_id   bigint,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index if not exists idx_shared_posts_status on public.shared_posts (status, created_at desc);

-- Row Level Security: this school-project version lets the app (anon key) read and write posts.
-- The app itself checks ownership (owner_uid) before editing/deleting.
alter table public.shared_posts enable row level security;

drop policy if exists "anon can read posts"   on public.shared_posts;
drop policy if exists "anon can insert posts" on public.shared_posts;
drop policy if exists "anon can update posts" on public.shared_posts;
drop policy if exists "anon can delete posts" on public.shared_posts;

create policy "anon can read posts"   on public.shared_posts for select using (true);
create policy "anon can insert posts" on public.shared_posts for insert with check (true);
create policy "anon can update posts" on public.shared_posts for update using (true);
create policy "anon can delete posts" on public.shared_posts for delete using (true);

-- Public bucket for food photos
insert into storage.buckets (id, name, public)
values ('food-images', 'food-images', true)
on conflict (id) do nothing;

drop policy if exists "anon can upload food images" on storage.objects;
drop policy if exists "anyone can view food images" on storage.objects;

create policy "anon can upload food images" on storage.objects
  for insert with check (bucket_id = 'food-images');
create policy "anyone can view food images" on storage.objects
  for select using (bucket_id = 'food-images');

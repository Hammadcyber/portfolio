-- Safe, non-destructive migration for the existing Supabase project.
-- Run in Supabase Dashboard > SQL Editor.
-- This migration creates missing tables and columns, but does not delete data.

create table if not exists public.portfolio_profile (
    id integer primary key check (id = 1),
    name text not null,
    bio text not null,
    profile_image_url text,
    profile_image_path text,
    social_links jsonb not null default '{}'::jsonb,
    updated_at timestamptz not null default now()
);

alter table public.portfolio_profile
    add column if not exists name text,
    add column if not exists bio text,
    add column if not exists profile_image_url text,
    add column if not exists profile_image_path text,
    add column if not exists social_links jsonb not null default '{}'::jsonb,
    add column if not exists updated_at timestamptz not null default now();

create table if not exists public.projects (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text not null,
    live_url text,
    github_url text,
    image_url text,
    image_path text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
);

alter table public.projects
    add column if not exists title text,
    add column if not exists description text,
    add column if not exists live_url text,
    add column if not exists github_url text,
    add column if not exists image_url text,
    add column if not exists image_path text,
    add column if not exists created_at timestamptz not null default now(),
    add column if not exists updated_at timestamptz not null default now();

create table if not exists public.contact_messages (
    id uuid primary key default gen_random_uuid(),
    name text not null check (char_length(btrim(name)) between 1 and 120),
    email text not null check (
        char_length(email) between 5 and 254
        and email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
    ),
    subject text not null check (char_length(btrim(subject)) between 1 and 160),
    message text not null check (char_length(btrim(message)) between 1 and 5000),
    created_at timestamptz not null default now()
);

alter table public.contact_messages
    add column if not exists name text,
    add column if not exists email text,
    add column if not exists subject text,
    add column if not exists message text,
    add column if not exists created_at timestamptz not null default now();

create index if not exists contact_messages_created_at_idx
    on public.contact_messages (created_at desc);

alter table public.portfolio_profile enable row level security;
alter table public.projects enable row level security;
alter table public.contact_messages enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.portfolio_profile, public.projects to anon, authenticated;
grant insert, update on public.portfolio_profile to authenticated;
grant insert, update, delete on public.projects to authenticated;
revoke all on public.contact_messages from public, anon, authenticated;
grant insert on public.contact_messages to anon;
grant insert, select on public.contact_messages to authenticated;

drop policy if exists "Public can read portfolio profile" on public.portfolio_profile;
create policy "Public can read portfolio profile"
    on public.portfolio_profile for select
    using (true);

drop policy if exists "Admin can insert portfolio profile" on public.portfolio_profile;
create policy "Admin can insert portfolio profile"
    on public.portfolio_profile for insert
    with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

drop policy if exists "Admin can update portfolio profile" on public.portfolio_profile;
create policy "Admin can update portfolio profile"
    on public.portfolio_profile for update
    using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'))
    with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

drop policy if exists "Public can read projects" on public.projects;
create policy "Public can read projects"
    on public.projects for select
    using (true);

drop policy if exists "Admin can insert projects" on public.projects;
create policy "Admin can insert projects"
    on public.projects for insert
    with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

drop policy if exists "Admin can update projects" on public.projects;
create policy "Admin can update projects"
    on public.projects for update
    using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'))
    with check (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

drop policy if exists "Admin can delete projects" on public.projects;
create policy "Admin can delete projects"
    on public.projects for delete
    using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

drop policy if exists "Anyone can submit contact messages" on public.contact_messages;
create policy "Anyone can submit contact messages"
    on public.contact_messages for insert
    to anon, authenticated
    with check (true);

drop policy if exists "Admin can read contact messages" on public.contact_messages;
create policy "Admin can read contact messages"
    on public.contact_messages for select
    to authenticated
    using (lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
    'portfolio-media',
    'portfolio-media',
    true,
    5242880,
    array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view portfolio media" on storage.objects;
create policy "Public can view portfolio media"
    on storage.objects for select
    using (bucket_id = 'portfolio-media');

drop policy if exists "Admin can upload portfolio media" on storage.objects;
create policy "Admin can upload portfolio media"
    on storage.objects for insert
    with check (
        bucket_id = 'portfolio-media'
        and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com')
    );

drop policy if exists "Admin can update portfolio media" on storage.objects;
create policy "Admin can update portfolio media"
    on storage.objects for update
    using (
        bucket_id = 'portfolio-media'
        and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com')
    )
    with check (
        bucket_id = 'portfolio-media'
        and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com')
    );

drop policy if exists "Admin can delete portfolio media" on storage.objects;
create policy "Admin can delete portfolio media"
    on storage.objects for delete
    using (
        bucket_id = 'portfolio-media'
        and lower(coalesce(auth.jwt() ->> 'email', '')) = lower('hammadbaloxh4@gmail.com')
    );

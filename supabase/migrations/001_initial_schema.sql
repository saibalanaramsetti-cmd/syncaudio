-- SyncTune Initial Schema (Login-Free Collaborative Music Rooms)
-- No user accounts, no auth.users dependencies, no mandatory profiles.

create extension if not exists pgcrypto;

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  code char(6) not null unique,
  name text not null check (char_length(name) between 1 and 80),
  host_id text not null,
  invite_token_hash text not null,
  host_token_hash text not null,
  is_private boolean not null default true,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists idx_rooms_code on public.rooms (code);
create index if not exists idx_rooms_expires_at on public.rooms (expires_at);

create table if not exists public.room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  participant_id text not null,
  display_name text not null check (char_length(display_name) between 1 and 40),
  role text not null check (role in ('host', 'listener')),
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  unique (room_id, participant_id)
);

create index if not exists idx_room_members_room_id on public.room_members (room_id);

create table if not exists public.tracks (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  uploaded_by text not null,
  title text not null check (char_length(title) between 1 and 160),
  artist text not null default 'Unknown Artist' check (char_length(artist) <= 160),
  album text not null default 'Single' check (char_length(album) <= 160),
  duration double precision not null default 0 check (duration >= 0),
  file_size bigint not null check (file_size > 0 and file_size <= 26214400),
  mime_type text not null check (mime_type in ('audio/mpeg', 'audio/mp3')),
  storage_path text not null,
  cover_data_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_tracks_room_id on public.tracks (room_id);

create table if not exists public.queue (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  track_id uuid not null references public.tracks(id) on delete cascade,
  added_by text not null,
  added_by_name text not null check (char_length(added_by_name) between 1 and 40),
  position integer not null check (position >= 0),
  is_played boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_queue_room_id_position on public.queue (room_id, position);

create table if not exists public.playback_state (
  room_id uuid primary key references public.rooms(id) on delete cascade,
  current_track_id uuid references public.tracks(id) on delete set null,
  is_playing boolean not null default false,
  playback_position double precision not null default 0 check (playback_position >= 0),
  server_timestamp timestamptz not null default now(),
  host_id text not null,
  playback_version bigint not null default 1,
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  participant_id text not null,
  display_name text not null check (char_length(display_name) between 1 and 40),
  content text not null check (char_length(content) between 1 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_messages_room_id_created on public.messages (room_id, created_at);

-- Enable Realtime on collaborative tables
alter publication supabase_realtime add table public.room_members;
alter publication supabase_realtime add table public.tracks;
alter publication supabase_realtime add table public.queue;
alter publication supabase_realtime add table public.playback_state;
alter publication supabase_realtime add table public.messages;

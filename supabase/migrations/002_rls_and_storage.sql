-- SyncTune Capability-Based RLS & Private Storage Security
-- Uses short-lived room invite tokens and host capability tokens passed in request headers
-- (x-room-token, x-host-token) instead of mandatory user accounts or service-role keys.

create or replace function public.request_header(header_name text)
returns text
language sql
stable
as $$
  select coalesce(
    (current_setting('request.headers', true)::jsonb ->> lower(header_name)),
    ''
  );
$$;

create or replace function public.sha256_hex(input text)
returns text
language sql
immutable
as $$
  select encode(pg_catalog.sha256(convert_to(coalesce(input, ''), 'UTF8')), 'hex');
$$;

create or replace function public.has_room_access(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = target_room_id
      and r.expires_at > now()
      and r.invite_token_hash = public.sha256_hex(public.request_header('x-room-token'))
  );
$$;

create or replace function public.is_room_host(target_room_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, extensions
as $$
  select exists (
    select 1
    from public.rooms r
    where r.id = target_room_id
      and r.expires_at > now()
      and r.invite_token_hash = public.sha256_hex(public.request_header('x-room-token'))
      and r.host_token_hash = public.sha256_hex(public.request_header('x-host-token'))
  );
$$;

-- Server time RPC for accurate playback clock offset estimation
create or replace function public.get_server_time()
returns timestamptz
language sql
stable
as $$
  select now();
$$;

-- Secure room join RPC: looks up room by 6-char code + invite token without exposing room list
create or replace function public.join_room_by_code(
  p_code text,
  p_invite_token text,
  p_participant_id text,
  p_display_name text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.rooms%rowtype;
begin
  select *
  into v_room
  from public.rooms
  where code = upper(trim(p_code))
    and expires_at > now();

  if not found then
    raise exception 'Room not found or expired';
  end if;

  if v_room.invite_token_hash <> public.sha256_hex(p_invite_token) then
    raise exception 'Invalid room invitation token';
  end if;

  insert into public.room_members (room_id, participant_id, display_name, role, last_seen_at)
  values (v_room.id, p_participant_id, trim(p_display_name), 'listener', now())
  on conflict (room_id, participant_id)
  do update set
    display_name = excluded.display_name,
    last_seen_at = now();

  return jsonb_build_object(
    'id', v_room.id,
    'code', v_room.code,
    'name', v_room.name,
    'host_id', v_room.host_id,
    'is_private', v_room.is_private,
    'created_at', v_room.created_at,
    'expires_at', v_room.expires_at
  );
end;
$$;

-- Enable RLS on all tables
alter table public.rooms enable row level security;
alter table public.room_members enable row level security;
alter table public.tracks enable row level security;
alter table public.queue enable row level security;
alter table public.playback_state enable row level security;
alter table public.messages enable row level security;

-- ROOMS policies: anyone can create a room; only token holders can read it; only host can update/delete
create policy "rooms_insert_any" on public.rooms
  for insert with check (true);

create policy "rooms_select_with_token" on public.rooms
  for select using (
    expires_at > now()
    and invite_token_hash = public.sha256_hex(public.request_header('x-room-token'))
  );

create policy "rooms_update_host" on public.rooms
  for update using (public.is_room_host(id));

create policy "rooms_delete_host" on public.rooms
  for delete using (public.is_room_host(id));

-- ROOM_MEMBERS policies
create policy "members_select_room" on public.room_members
  for select using (public.has_room_access(room_id));

create policy "members_insert_room" on public.room_members
  for insert with check (public.has_room_access(room_id));

create policy "members_update_room" on public.room_members
  for update using (public.has_room_access(room_id));

create policy "members_delete_room" on public.room_members
  for delete using (public.has_room_access(room_id));

-- TRACKS policies
create policy "tracks_select_room" on public.tracks
  for select using (public.has_room_access(room_id));

create policy "tracks_insert_room" on public.tracks
  for insert with check (public.has_room_access(room_id));

create policy "tracks_delete_host" on public.tracks
  for delete using (public.is_room_host(room_id));

-- QUEUE policies
create policy "queue_select_room" on public.queue
  for select using (public.has_room_access(room_id));

create policy "queue_insert_room" on public.queue
  for insert with check (public.has_room_access(room_id));

create policy "queue_update_host" on public.queue
  for update using (public.is_room_host(room_id));

create policy "queue_delete_host" on public.queue
  for delete using (public.is_room_host(room_id));

-- PLAYBACK_STATE policies: all room members can read; ONLY host can mutate playback state
create policy "playback_select_room" on public.playback_state
  for select using (public.has_room_access(room_id));

create policy "playback_insert_host" on public.playback_state
  for insert with check (public.is_room_host(room_id));

create policy "playback_update_host" on public.playback_state
  for update using (public.is_room_host(room_id));

-- MESSAGES policies
create policy "messages_select_room" on public.messages
  for select using (public.has_room_access(room_id));

create policy "messages_insert_room" on public.messages
  for insert with check (public.has_room_access(room_id));

-- Private Storage Bucket for room MP3 files (25MB max, MP3 only)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'room-audio',
  'room-audio',
  false,
  26214400,
  array['audio/mpeg', 'audio/mp3']
)
on conflict (id) do update set
  public = false,
  file_size_limit = 26214400,
  allowed_mime_types = array['audio/mpeg', 'audio/mp3'];

-- Storage RLS: path format is "<room_id>/<track_uuid>.mp3"
create policy "room_audio_select" on storage.objects
  for select using (
    bucket_id = 'room-audio'
    and public.has_room_access(((storage.foldername(name))[1])::uuid)
  );

create policy "room_audio_insert" on storage.objects
  for insert with check (
    bucket_id = 'room-audio'
    and public.has_room_access(((storage.foldername(name))[1])::uuid)
  );

create policy "room_audio_delete" on storage.objects
  for delete using (
    bucket_id = 'room-audio'
    and public.is_room_host(((storage.foldername(name))[1])::uuid)
  );

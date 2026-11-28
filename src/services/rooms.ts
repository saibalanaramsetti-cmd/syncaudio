import type { ChatMessage, Room, RoomCredentials, RoomMember } from '../types';
import { generateCapabilityToken, generateRoomCode, safeRandomUUID, sha256Hex } from '../utils/roomCode';
import { getRoomScopedSupabase, getSupabaseClient } from './supabase';

export async function createOnlineRoom(params: {
  roomName: string;
  hostId: string;
  hostDisplayName: string;
}): Promise<{ room: Room; credentials: RoomCredentials }> {
  const supabase = getSupabaseClient();
  const code = generateRoomCode();
  const inviteToken = code;
  const hostToken = generateCapabilityToken(24);
  const [inviteTokenHash, hostTokenHash] = await Promise.all([
    sha256Hex(inviteToken),
    sha256Hex(hostToken),
  ]);

  const roomId = safeRandomUUID();
  const { error: roomError } = await supabase.from('rooms').insert({
    id: roomId,
    code,
    name: params.roomName.trim().slice(0, 80),
    host_id: params.hostId,
    invite_token_hash: inviteTokenHash,
    host_token_hash: hostTokenHash,
    is_private: true,
  });

  if (roomError) {
    throw new Error(`Failed to create room: ${roomError.message}`);
  }

  const scoped = getRoomScopedSupabase(inviteToken, hostToken);

  const { error: memberError } = await scoped.from('room_members').insert({
    room_id: roomId,
    participant_id: params.hostId,
    display_name: params.hostDisplayName.trim().slice(0, 40),
    role: 'host',
  });

  if (memberError) {
    throw new Error(`Failed to register host member: ${memberError.message}`);
  }

  const { error: playbackError } = await scoped.from('playback_state').insert({
    room_id: roomId,
    current_track_id: null,
    is_playing: false,
    playback_position: 0,
    host_id: params.hostId,
    playback_version: 1,
  });

  if (playbackError) {
    throw new Error(`Failed to initialize playback state: ${playbackError.message}`);
  }

  const nowIso = new Date().toISOString();
  const room: Room = {
    id: roomId,
    code,
    name: params.roomName.trim().slice(0, 80),
    hostId: params.hostId,
    isPrivate: true,
    createdAt: nowIso,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  };

  const credentials: RoomCredentials = {
    roomId,
    code,
    roomName: room.name,
    inviteToken,
    hostToken,
    isHost: true,
  };

  return { room, credentials };
}

export async function joinOnlineRoom(params: {
  code: string;
  participantId: string;
  displayName: string;
}): Promise<{ room: Room; credentials: RoomCredentials }> {
  const supabase = getSupabaseClient();
  const cleanCode = params.code.trim().toUpperCase();

  const { data, error } = await supabase.rpc('join_room_by_code', {
    p_code: cleanCode,
    p_invite_token: cleanCode,
    p_participant_id: params.participantId,
    p_display_name: params.displayName.trim().slice(0, 40),
  });

  if (error || !data) {
    throw new Error(error?.message || 'Unable to join room. Check the 6-character room code.');
  }

  const room: Room = {
    id: data.id,
    code: data.code,
    name: data.name,
    hostId: data.host_id,
    isPrivate: data.is_private,
    createdAt: data.created_at,
    expiresAt: data.expires_at,
  };

  const credentials: RoomCredentials = {
    roomId: room.id,
    code: room.code,
    roomName: room.name,
    inviteToken: cleanCode,
    isHost: room.hostId === params.participantId,
  };

  return { room, credentials };
}

export async function leaveOnlineRoom(
  creds: RoomCredentials,
  participantId: string
): Promise<void> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  await scoped
    .from('room_members')
    .delete()
    .eq('room_id', creds.roomId)
    .eq('participant_id', participantId);
}

export async function closeOnlineRoom(creds: RoomCredentials): Promise<void> {
  if (!creds.isHost || !creds.hostToken) return;
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);

  // Remove uploaded MP3 files for this room from private storage
  const { data: files } = await scoped.storage.from('room-audio').list(creds.roomId);
  if (files && files.length > 0) {
    const paths = files.map((f) => `${creds.roomId}/${f.name}`);
    await scoped.storage.from('room-audio').remove(paths);
  }

  // Delete the room (cascades to members, tracks, queue, playback_state, messages)
  await scoped.from('rooms').delete().eq('id', creds.roomId);
}

export async function fetchRoomMembers(creds: RoomCredentials): Promise<RoomMember[]> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { data, error } = await scoped
    .from('room_members')
    .select('*')
    .eq('room_id', creds.roomId)
    .order('joined_at', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    roomId: row.room_id,
    participantId: row.participant_id,
    displayName: row.display_name,
    role: row.role,
    joinedAt: row.joined_at,
    lastSeenAt: row.last_seen_at,
  }));
}

export async function fetchMessages(creds: RoomCredentials): Promise<ChatMessage[]> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { data, error } = await scoped
    .from('messages')
    .select('*')
    .eq('room_id', creds.roomId)
    .order('created_at', { ascending: true })
    .limit(200);

  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    id: row.id,
    roomId: row.room_id,
    participantId: row.participant_id,
    displayName: row.display_name,
    content: row.content,
    createdAt: row.created_at,
  }));
}

export async function sendChatMessage(
  creds: RoomCredentials,
  participantId: string,
  displayName: string,
  content: string
): Promise<void> {
  const trimmed = content.trim();
  if (!trimmed) return;
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { error } = await scoped.from('messages').insert({
    room_id: creds.roomId,
    participant_id: participantId,
    display_name: displayName.trim().slice(0, 40),
    content: trimmed.slice(0, 1000),
  });
  if (error) throw new Error(error.message);
}

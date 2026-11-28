import type { PlaybackState, RoomCredentials } from '../types';
import { estimateClockOffsetMs } from '../utils/syncClock';
import { getRoomScopedSupabase, getSupabaseClient } from './supabase';

export async function calibrateServerClockOffset(): Promise<number> {
  const supabase = getSupabaseClient();
  let bestRtt = Infinity;
  let bestOffset = 0;

  // Take 3 quick samples and pick the lowest-RTT one for tightest speaker sync
  for (let i = 0; i < 3; i++) {
    const localSend = Date.now();
    const { data, error } = await supabase.rpc('get_server_time');
    const localReceive = Date.now();
    if (!error && data) {
      const serverMs = new Date(data as string).getTime();
      if (Number.isFinite(serverMs)) {
        const rtt = Math.max(0, localReceive - localSend);
        if (rtt < bestRtt) {
          bestRtt = rtt;
          bestOffset = estimateClockOffsetMs(localSend, serverMs, localReceive);
        }
      }
    }
  }
  return bestOffset;
}

export async function fetchPlaybackState(
  creds: RoomCredentials
): Promise<PlaybackState | null> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { data, error } = await scoped
    .from('playback_state')
    .select('*')
    .eq('room_id', creds.roomId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return {
    roomId: data.room_id,
    currentTrackId: data.current_track_id,
    isPlaying: data.is_playing,
    playbackPosition: data.playback_position,
    serverTimestamp: new Date(data.server_timestamp).getTime(),
    hostId: data.host_id,
    playbackVersion: data.playback_version,
  };
}

export async function updateHostPlaybackState(
  creds: RoomCredentials,
  nextState: {
    currentTrackId: string | null;
    isPlaying: boolean;
    playbackPosition: number;
    playbackVersion: number;
  }
): Promise<void> {
  if (!creds.isHost || !creds.hostToken) {
    throw new Error('Only the room host can control playback.');
  }
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { error } = await scoped
    .from('playback_state')
    .update({
      current_track_id: nextState.currentTrackId,
      is_playing: nextState.isPlaying,
      playback_position: Math.max(0, nextState.playbackPosition),
      server_timestamp: new Date().toISOString(),
      playback_version: nextState.playbackVersion,
      updated_at: new Date().toISOString(),
    })
    .eq('room_id', creds.roomId);

  if (error) throw new Error(error.message);
}

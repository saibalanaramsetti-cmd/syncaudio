import type { QueueItem, RoomCredentials, TrackMetadata } from '../types';
import { extractTrackMetadata, validateAudioFile } from '../utils/audioMetadata';
import { safeRandomUUID } from '../utils/roomCode';
import { fetchYouTubeMetadata, parseYouTubeInput } from '../utils/youtube';
import { getRoomScopedSupabase } from './supabase';

const AUDIO_BUCKET = 'room-audio';

export async function uploadRoomTrack(params: {
  creds: RoomCredentials;
  file: File;
  participantId: string;
  displayName: string;
  nextPosition: number;
}): Promise<{ track: TrackMetadata; queueItem: QueueItem }> {
  const validation = await validateAudioFile(params.file);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid audio file.');
  }

  const meta = await extractTrackMetadata(params.file, 'supabase');
  const trackId = safeRandomUUID();
  const rawExt = params.file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'mp3';
  const storagePath = `${params.creds.roomId}/${trackId}.${rawExt}`;
  const mimeType = params.file.type || 'audio/mpeg';
  const scoped = getRoomScopedSupabase(params.creds.inviteToken, params.creds.hostToken);

  const { error: uploadError } = await scoped.storage
    .from(AUDIO_BUCKET)
    .upload(storagePath, params.file, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new Error(`Upload failed: ${uploadError.message}`);
  }

  const coverToStore =
    meta.artworkUrl && meta.artworkUrl.length < 150000 ? meta.artworkUrl : null;

  const { error: trackError } = await scoped.from('tracks').insert({
    id: trackId,
    room_id: params.creds.roomId,
    uploaded_by: params.participantId,
    title: meta.title.slice(0, 160),
    artist: meta.artist.slice(0, 160),
    album: meta.album.slice(0, 160),
    duration: meta.duration,
    file_size: params.file.size,
    mime_type: mimeType,
    storage_path: storagePath,
    cover_data_url: coverToStore,
  });

  if (trackError) {
    throw new Error(`Failed to save track metadata: ${trackError.message}`);
  }

  const queueId = safeRandomUUID();
  const { error: queueError } = await scoped.from('queue').insert({
    id: queueId,
    room_id: params.creds.roomId,
    track_id: trackId,
    added_by: params.participantId,
    added_by_name: params.displayName.trim().slice(0, 40),
    position: params.nextPosition,
    is_played: false,
  });

  if (queueError) {
    throw new Error(`Failed to add track to queue: ${queueError.message}`);
  }

  const track: TrackMetadata = {
    ...meta,
    id: trackId,
    storagePath,
    source: 'supabase',
  };

  const queueItem: QueueItem = {
    id: queueId,
    roomId: params.creds.roomId,
    trackId,
    track,
    addedBy: params.participantId,
    addedByName: params.displayName,
    position: params.nextPosition,
    isPlayed: false,
    createdAt: new Date().toISOString(),
  };

  return { track, queueItem };
}

export async function addYoutubeTrackToRoom(params: {
  creds: RoomCredentials;
  youtubeUrl: string;
  participantId: string;
  displayName: string;
  nextPosition: number;
}): Promise<{ track: TrackMetadata; queueItem: QueueItem }> {
  const parsed = parseYouTubeInput(params.youtubeUrl);
  if (!parsed) {
    throw new Error(
      'Invalid YouTube URL. Paste a valid YouTube video or playlist link.'
    );
  }

  const ytMeta = await fetchYouTubeMetadata(parsed.kind, parsed.id);
  const trackId = safeRandomUUID();
  const storagePath =
    parsed.kind === 'playlist' ? `youtube-playlist:${parsed.id}` : `youtube:${parsed.id}`;
  const scoped = getRoomScopedSupabase(params.creds.inviteToken, params.creds.hostToken);

  const { error: trackError } = await scoped.from('tracks').insert({
    id: trackId,
    room_id: params.creds.roomId,
    uploaded_by: params.participantId,
    title: ytMeta.title,
    artist: ytMeta.author,
    album: 'YouTube',
    duration: 0,
    file_size: 1,
    mime_type: 'audio/youtube',
    storage_path: storagePath,
    cover_data_url: ytMeta.thumbnailUrl,
  });

  if (trackError) {
    throw new Error(`Failed to save YouTube track: ${trackError.message}`);
  }

  const queueId = safeRandomUUID();
  const { error: queueError } = await scoped.from('queue').insert({
    id: queueId,
    room_id: params.creds.roomId,
    track_id: trackId,
    added_by: params.participantId,
    added_by_name: params.displayName.trim().slice(0, 40),
    position: params.nextPosition,
    is_played: false,
  });

  if (queueError) {
    throw new Error(`Failed to add YouTube track to queue: ${queueError.message}`);
  }

  const track: TrackMetadata = {
    id: trackId,
    title: ytMeta.title,
    artist: ytMeta.author,
    album: 'YouTube',
    duration: 0,
    artworkUrl: ytMeta.thumbnailUrl,
    mimeType: 'audio/youtube',
    storagePath,
    addedAt: new Date().toISOString(),
    source: 'youtube',
  };

  const queueItem: QueueItem = {
    id: queueId,
    roomId: params.creds.roomId,
    trackId,
    track,
    addedBy: params.participantId,
    addedByName: params.displayName,
    position: params.nextPosition,
    isPlayed: false,
    createdAt: new Date().toISOString(),
  };

  return { track, queueItem };
}

export async function fetchRoomQueue(creds: RoomCredentials): Promise<QueueItem[]> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { data, error } = await scoped
    .from('queue')
    .select('*, tracks(*)')
    .eq('room_id', creds.roomId)
    .order('position', { ascending: true });

  if (error) throw new Error(error.message);

  return (data ?? [])
    .filter((row) => row.tracks)
    .map((row) => ({
      id: row.id,
      roomId: row.room_id,
      trackId: row.track_id,
      addedBy: row.added_by,
      addedByName: row.added_by_name,
      position: row.position,
      isPlayed: row.is_played,
      createdAt: row.created_at,
      track: {
        id: row.tracks.id,
        title: row.tracks.title,
        artist: row.tracks.artist,
        album: row.tracks.album,
        duration: row.tracks.duration,
        artworkUrl: row.tracks.cover_data_url ?? undefined,
        fileSize: row.tracks.file_size,
        mimeType: row.tracks.mime_type,
        storagePath: row.tracks.storage_path,
        addedAt: row.tracks.created_at,
        source:
          String(row.tracks.storage_path || '').startsWith('youtube:') ||
          String(row.tracks.storage_path || '').startsWith('youtube-playlist:')
            ? ('youtube' as const)
            : ('supabase' as const),
      },
    }));
}

export async function getSignedTrackUrl(
  creds: RoomCredentials,
  storagePath: string
): Promise<string> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { data, error } = await scoped.storage
    .from(AUDIO_BUCKET)
    .createSignedUrl(storagePath, 3600);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Failed to generate signed audio URL.');
  }
  return data.signedUrl;
}

export async function removeQueueItem(
  creds: RoomCredentials,
  queueItemId: string
): Promise<void> {
  const scoped = getRoomScopedSupabase(creds.inviteToken, creds.hostToken);
  const { error } = await scoped
    .from('queue')
    .delete()
    .eq('id', queueItemId)
    .eq('room_id', creds.roomId);
  if (error) throw new Error(error.message);
}

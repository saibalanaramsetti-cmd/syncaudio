export type ListeningMode = 'online' | 'offline-personal' | 'offline-group';

export type ConnectionStatus = 'online' | 'offline' | 'reconnecting';

export type RepeatMode = 'off' | 'all' | 'one';

export interface LocalIdentity {
  participantId: string;
  displayName: string;
  createdAt: string;
  updatedAt: string;
}

export interface TrackMetadata {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number; // seconds
  artworkUrl?: string; // data URL or object URL
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  addedAt: string;
  source: 'local' | 'supabase' | 'lan' | 'youtube';
  /** For local tracks: whether audio blob is stored in IndexedDB */
  hasStoredBlob?: boolean;
  /** For Supabase tracks: storage path in private bucket */
  storagePath?: string;
  /** For LAN companion tracks: relative HTTP URL */
  streamUrl?: string;
}

export interface Playlist {
  id: string;
  name: string;
  description?: string;
  trackIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface RecentlyPlayedEntry {
  trackId: string;
  playedAt: string;
  mode: ListeningMode;
}

export interface Room {
  id: string;
  code: string;
  name: string;
  hostId: string;
  isPrivate: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface RoomCredentials {
  roomId: string;
  code: string;
  roomName: string;
  inviteToken: string;
  hostToken?: string;
  isHost: boolean;
}

export interface RoomMember {
  id: string;
  roomId: string;
  participantId: string;
  displayName: string;
  role: 'host' | 'listener';
  joinedAt: string;
  lastSeenAt: string;
}

export interface QueueItem {
  id: string;
  roomId: string;
  trackId: string;
  track: TrackMetadata;
  addedBy: string;
  addedByName: string;
  position: number;
  isPlayed: boolean;
  createdAt: string;
}

export interface PlaybackState {
  roomId: string;
  currentTrackId: string | null;
  currentTrack?: TrackMetadata | null;
  isPlaying: boolean;
  playbackPosition: number; // seconds at serverTimestamp
  serverTimestamp: number; // epoch ms
  hostId: string;
  playbackVersion: number;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  participantId: string;
  displayName: string;
  content: string;
  createdAt: string;
}

export interface ToastNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  title: string;
  message?: string;
}

export interface LocalGroupSessionInfo {
  mode: 'companion-ws' | 'webrtc-manual';
  roomCode: string;
  roomName: string;
  hostName: string;
  isHost: boolean;
  serverUrl?: string;
  connectedPeers: number;
  status: 'disconnected' | 'connecting' | 'connected' | 'error';
  errorMessage?: string;
}

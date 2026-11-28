import type {
  LocalIdentity,
  ListeningMode,
  Playlist,
  RecentlyPlayedEntry,
  RoomCredentials,
  TrackMetadata,
} from '../types';
import { safeRandomUUID } from '../utils/roomCode';

const DB_NAME = 'synctune-db';
const DB_VERSION = 1;

const STORE_TRACKS = 'tracks';
const STORE_BLOBS = 'audioBlobs';
const STORE_PLAYLISTS = 'playlists';
const STORE_RECENT = 'recentlyPlayed';
const STORE_KV = 'preferences';

const IDENTITY_KEY = 'synctune_identity';
const ROOM_CREDS_KEY = 'synctune_active_room';

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TRACKS)) {
        db.createObjectStore(STORE_TRACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_BLOBS)) {
        db.createObjectStore(STORE_BLOBS);
      }
      if (!db.objectStoreNames.contains(STORE_PLAYLISTS)) {
        db.createObjectStore(STORE_PLAYLISTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_RECENT)) {
        db.createObjectStore(STORE_RECENT, { keyPath: 'trackId' });
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

function txPromise<T>(
  storeName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const tx = db.transaction(storeName, mode);
        const store = tx.objectStore(storeName);
        const req = fn(store);
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      })
  );
}

// --- Temporary Anonymous Identity (No Login / No Registration) ---

export function getOrCreateIdentity(): LocalIdentity {
  try {
    const raw = localStorage.getItem(IDENTITY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalIdentity;
      if (parsed.participantId) return parsed;
    }
  } catch {
    // Ignore parse error and regenerate
  }

  const now = new Date().toISOString();
  const identity: LocalIdentity = {
    participantId: safeRandomUUID(),
    displayName: '',
    createdAt: now,
    updatedAt: now,
  };
  saveIdentity(identity);
  return identity;
}

export function saveIdentity(identity: LocalIdentity): void {
  const updated: LocalIdentity = {
    ...identity,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(IDENTITY_KEY, JSON.stringify(updated));
  void txPromise(STORE_KV, 'readwrite', (s) => s.put(updated, IDENTITY_KEY)).catch(() => {});
}

export function updateDisplayName(displayName: string): LocalIdentity {
  const current = getOrCreateIdentity();
  const next: LocalIdentity = {
    ...current,
    displayName: displayName.trim().slice(0, 40),
    updatedAt: new Date().toISOString(),
  };
  saveIdentity(next);
  return next;
}

export function getSavedRoomCredentials(): RoomCredentials | null {
  try {
    const raw = localStorage.getItem(ROOM_CREDS_KEY);
    return raw ? (JSON.parse(raw) as RoomCredentials) : null;
  } catch {
    return null;
  }
}

export function saveRoomCredentials(creds: RoomCredentials | null): void {
  if (!creds) {
    localStorage.removeItem(ROOM_CREDS_KEY);
  } else {
    localStorage.setItem(ROOM_CREDS_KEY, JSON.stringify(creds));
  }
}

// --- Offline Track Metadata & Audio Blobs ---

export async function getAllLocalTracks(): Promise<TrackMetadata[]> {
  const items = await txPromise<TrackMetadata[]>(STORE_TRACKS, 'readonly', (s) => s.getAll());
  return items.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
}

export async function saveLocalTrack(
  metadata: TrackMetadata,
  blob?: Blob
): Promise<{ storedBlob: boolean }> {
  let storedBlob = false;
  if (blob) {
    try {
      await txPromise(STORE_BLOBS, 'readwrite', (s) => s.put(blob, metadata.id));
      storedBlob = true;
    } catch {
      // Browser storage quota exceeded or restricted; keep metadata with hasStoredBlob = false
      storedBlob = false;
    }
  }
  const record: TrackMetadata = { ...metadata, hasStoredBlob: storedBlob };
  await txPromise(STORE_TRACKS, 'readwrite', (s) => s.put(record));
  return { storedBlob };
}

export async function getLocalAudioBlob(trackId: string): Promise<Blob | null> {
  const blob = await txPromise<Blob | undefined>(STORE_BLOBS, 'readonly', (s) =>
    s.get(trackId)
  );
  return blob ?? null;
}

export async function deleteLocalTrack(trackId: string): Promise<void> {
  await Promise.all([
    txPromise(STORE_TRACKS, 'readwrite', (s) => s.delete(trackId)),
    txPromise(STORE_BLOBS, 'readwrite', (s) => s.delete(trackId)),
  ]);
}

// --- Playlists ---

export async function getAllPlaylists(): Promise<Playlist[]> {
  const items = await txPromise<Playlist[]>(STORE_PLAYLISTS, 'readonly', (s) => s.getAll());
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function savePlaylist(playlist: Playlist): Promise<void> {
  await txPromise(STORE_PLAYLISTS, 'readwrite', (s) => s.put(playlist));
}

export async function deletePlaylist(playlistId: string): Promise<void> {
  await txPromise(STORE_PLAYLISTS, 'readwrite', (s) => s.delete(playlistId));
}

// --- Recently Played ---

export async function recordRecentlyPlayed(
  trackId: string,
  mode: ListeningMode
): Promise<void> {
  const entry: RecentlyPlayedEntry = {
    trackId,
    playedAt: new Date().toISOString(),
    mode,
  };
  await txPromise(STORE_RECENT, 'readwrite', (s) => s.put(entry));
}

export async function getRecentlyPlayed(): Promise<RecentlyPlayedEntry[]> {
  const items = await txPromise<RecentlyPlayedEntry[]>(STORE_RECENT, 'readonly', (s) =>
    s.getAll()
  );
  return items.sort((a, b) => b.playedAt.localeCompare(a.playedAt)).slice(0, 20);
}

// --- Storage Quota & Clear Local Data ---

export async function getStorageEstimate(): Promise<{
  usageBytes: number;
  quotaBytes: number;
  persisted: boolean;
}> {
  let usageBytes = 0;
  let quotaBytes = 0;
  let persisted = false;
  if (navigator.storage?.estimate) {
    const est = await navigator.storage.estimate();
    usageBytes = est.usage ?? 0;
    quotaBytes = est.quota ?? 0;
  }
  if (navigator.storage?.persisted) {
    persisted = await navigator.storage.persisted().catch(() => false);
  }
  return { usageBytes, quotaBytes, persisted };
}

export async function clearAllLocalData(): Promise<void> {
  localStorage.removeItem(IDENTITY_KEY);
  localStorage.removeItem(ROOM_CREDS_KEY);
  const db = await openDb();
  const stores = [STORE_TRACKS, STORE_BLOBS, STORE_PLAYLISTS, STORE_RECENT, STORE_KV];
  await Promise.all(
    stores.map(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const tx = db.transaction(name, 'readwrite');
          const req = tx.objectStore(name).clear();
          req.onsuccess = () => resolve();
          req.onerror = () => reject(req.error);
        })
    )
  );
}

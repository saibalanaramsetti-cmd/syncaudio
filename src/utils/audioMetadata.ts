import type { TrackMetadata } from '../types';
import { safeRandomUUID } from './roomCode';

export const MAX_MP3_SIZE_BYTES = 25 * 1024 * 1024; // 25 MB

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate that a user-selected file is a genuine MP3 within the 25MB limit.
 * Checks extension, MIME type, size, and MP3/ID3v2 magic header bytes.
 */
export async function validateMp3File(file: File): Promise<ValidationResult> {
  if (file.size === 0) {
    return { valid: false, error: `"${file.name}" is empty.` };
  }
  if (file.size > MAX_MP3_SIZE_BYTES) {
    return {
      valid: false,
      error: `"${file.name}" exceeds the 25 MB limit (${(file.size / 1024 / 1024).toFixed(1)} MB).`,
    };
  }

  const lowerName = file.name.toLowerCase();
  const validMime =
    file.type === 'audio/mpeg' ||
    file.type === 'audio/mp3' ||
    file.type === '' ||
    lowerName.endsWith('.mp3');

  if (!validMime) {
    return { valid: false, error: `"${file.name}" is not an MP3 audio file.` };
  }

  // Inspect first 4 bytes for ID3v2 ("ID3") or MPEG frame sync (0xFF 0xE0..0xFF)
  const headerBuf = await file.slice(0, 4).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  const isId3 = bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
  const isMpegSync = bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0;

  if (!isId3 && !isMpegSync && !lowerName.endsWith('.mp3')) {
    return { valid: false, error: `"${file.name}" failed MP3 header verification.` };
  }

  return { valid: true };
}

function decodeTextFrame(bytes: Uint8Array): string {
  if (bytes.length === 0) return '';
  const encoding = bytes[0];
  const payload = bytes.slice(1);
  try {
    if (encoding === 0) {
      return new TextDecoder('iso-8859-1').decode(payload).replace(/\0/g, '').trim();
    }
    if (encoding === 1 || encoding === 2) {
      return new TextDecoder('utf-16').decode(payload).replace(/\0/g, '').trim();
    }
    return new TextDecoder('utf-8').decode(payload).replace(/\0/g, '').trim();
  } catch {
    return '';
  }
}

function extractApicDataUrl(bytes: Uint8Array): string | undefined {
  if (bytes.length < 10) return undefined;
  let offset = 1; // skip text encoding byte
  while (offset < bytes.length && bytes[offset] !== 0) offset++;
  const mime =
    new TextDecoder('ascii').decode(bytes.slice(1, offset)) || 'image/jpeg';
  offset += 2; // skip null terminator + picture type byte
  // skip description (null-terminated)
  while (offset < bytes.length && bytes[offset] !== 0) offset++;
  offset++;
  if (offset >= bytes.length) return undefined;
  const imageBytes = bytes.slice(offset);
  if (imageBytes.length === 0 || imageBytes.length > 2 * 1024 * 1024) {
    return undefined;
  }
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < imageBytes.length; i += chunkSize) {
    binary += String.fromCharCode(...imageBytes.subarray(i, i + chunkSize));
  }
  return `data:${mime};base64,${btoa(binary)}`;
}

/**
 * Lightweight ID3v2.3 / ID3v2.4 tag parser for title, artist, album, and APIC artwork.
 */
async function parseId3v2(file: File): Promise<{
  title?: string;
  artist?: string;
  album?: string;
  artworkUrl?: string;
}> {
  const header = new Uint8Array(await file.slice(0, 10).arrayBuffer());
  if (header[0] !== 0x49 || header[1] !== 0x44 || header[2] !== 0x33) {
    return {};
  }
  const majorVersion = header[3];
  const tagSize =
    ((header[6] & 0x7f) << 21) |
    ((header[7] & 0x7f) << 14) |
    ((header[8] & 0x7f) << 7) |
    (header[9] & 0x7f);

  const readLimit = Math.min(tagSize + 10, 2 * 1024 * 1024);
  const tagBytes = new Uint8Array(await file.slice(10, readLimit).arrayBuffer());

  let offset = 0;
  const result: {
    title?: string;
    artist?: string;
    album?: string;
    artworkUrl?: string;
  } = {};

  while (offset + 10 <= tagBytes.length) {
    const frameId = String.fromCharCode(
      tagBytes[offset],
      tagBytes[offset + 1],
      tagBytes[offset + 2],
      tagBytes[offset + 3]
    );
    if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

    const frameSize =
      majorVersion === 4
        ? ((tagBytes[offset + 4] & 0x7f) << 21) |
          ((tagBytes[offset + 5] & 0x7f) << 14) |
          ((tagBytes[offset + 6] & 0x7f) << 7) |
          (tagBytes[offset + 7] & 0x7f)
        : (tagBytes[offset + 4] << 24) |
          (tagBytes[offset + 5] << 16) |
          (tagBytes[offset + 6] << 8) |
          tagBytes[offset + 7];

    if (frameSize <= 0 || offset + 10 + frameSize > tagBytes.length) break;

    const framePayload = tagBytes.subarray(offset + 10, offset + 10 + frameSize);
    if (frameId === 'TIT2') result.title = decodeTextFrame(framePayload);
    else if (frameId === 'TPE1') result.artist = decodeTextFrame(framePayload);
    else if (frameId === 'TALB') result.album = decodeTextFrame(framePayload);
    else if (frameId === 'APIC' && !result.artworkUrl) {
      result.artworkUrl = extractApicDataUrl(framePayload);
    }

    offset += 10 + frameSize;
  }

  return result;
}

/** Extract audio duration in seconds using a temporary HTMLAudioElement. */
export function probeAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const cleanup = () => {
      URL.revokeObjectURL(url);
      audio.removeAttribute('src');
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : 0;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      cleanup();
      resolve(0);
    };
    audio.src = url;
  });
}

/** Generate a deterministic dark-purple SVG data URL artwork for tracks without embedded art. */
export function generateFallbackArtwork(seedText: string): string {
  let hash = 0;
  for (let i = 0; i < seedText.length; i++) {
    hash = (hash * 31 + seedText.charCodeAt(i)) >>> 0;
  }
  const hue1 = 255 + (hash % 45);
  const hue2 = 280 + ((hash >> 6) % 50);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="hsl(${hue1},70%,32%)"/><stop offset="100%" stop-color="hsl(${hue2},65%,12%)"/></linearGradient></defs><rect width="240" height="240" fill="url(#g)"/><circle cx="120" cy="120" r="64" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="4"/><circle cx="120" cy="120" r="18" fill="rgba(255,255,255,0.22)"/></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/** Parse filename fallback e.g. "Artist - Song Title.mp3". */
function parseFilenameFallback(fileName: string): { title: string; artist: string } {
  const base = fileName.replace(/\.[^/.]+$/, '').trim();
  const dashIdx = base.indexOf(' - ');
  if (dashIdx > 0) {
    return {
      artist: base.slice(0, dashIdx).trim() || 'Unknown Artist',
      title: base.slice(dashIdx + 3).trim() || base,
    };
  }
  return { artist: 'Unknown Artist', title: base || 'Untitled Track' };
}

export async function extractTrackMetadata(
  file: File,
  source: TrackMetadata['source'] = 'local'
): Promise<TrackMetadata> {
  const [id3, duration] = await Promise.all([
    parseId3v2(file).catch(() => ({} as Awaited<ReturnType<typeof parseId3v2>>)),
    probeAudioDuration(file),
  ]);

  const fallback = parseFilenameFallback(file.name);
  const title = id3.title || fallback.title;
  const artist = id3.artist || fallback.artist;
  const album = id3.album || 'Single';
  const artworkUrl = id3.artworkUrl || generateFallbackArtwork(`${title}-${artist}`);

  return {
    id: safeRandomUUID(),
    title,
    artist,
    album,
    duration,
    artworkUrl,
    fileName: file.name,
    fileSize: file.size,
    mimeType: file.type || 'audio/mpeg',
    addedAt: new Date().toISOString(),
    source,
    hasStoredBlob: source === 'local',
  };
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

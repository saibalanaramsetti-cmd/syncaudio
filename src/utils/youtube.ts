export type ParsedYouTubeTarget =
  | { kind: 'video'; id: string }
  | { kind: 'playlist'; id: string };

/**
 * Parse a YouTube video or playlist URL into { kind, id }.
 */
export function parseYouTubeInput(rawUrl: string): ParsedYouTubeTarget | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { kind: 'video', id: trimmed };
  }

  try {
    const url = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? { kind: 'video', id } : null;
    }

    if (
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com'
    ) {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) {
        return { kind: 'video', id: v };
      }

      const list = url.searchParams.get('list');
      if (list && /^[a-zA-Z0-9_-]{10,}$/.test(list)) {
        return { kind: 'playlist', id: list };
      }

      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
          ? { kind: 'video', id: parts[1] }
          : null;
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function extractYouTubeVideoId(rawUrl: string): string | null {
  const parsed = parseYouTubeInput(rawUrl);
  return parsed?.kind === 'video' ? parsed.id : null;
}

/**
 * Fetch video or playlist title and author via YouTube's public no-key oEmbed endpoint.
 */
export async function fetchYouTubeMetadata(
  kind: 'video' | 'playlist',
  id: string
): Promise<{
  title: string;
  author: string;
  thumbnailUrl?: string;
}> {
  const targetUrl =
    kind === 'playlist'
      ? `https://www.youtube.com/playlist?list=${id}`
      : `https://www.youtube.com/watch?v=${id}`;

  const defaultThumb =
    kind === 'video' ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;

  try {
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`
    );
    if (res.ok) {
      const data = (await res.json()) as {
        title?: string;
        author_name?: string;
        thumbnail_url?: string;
      };
      return {
        title: (
          data.title || (kind === 'playlist' ? `YouTube Playlist (${id})` : `YouTube (${id})`)
        ).slice(0, 160),
        author: (data.author_name || 'YouTube').slice(0, 160),
        thumbnailUrl: data.thumbnail_url || defaultThumb,
      };
    }
  } catch {
    // Fallback if oEmbed is unreachable
  }
  return {
    title: kind === 'playlist' ? `YouTube Playlist (${id})` : `YouTube Video (${id})`,
    author: 'YouTube',
    thumbnailUrl: defaultThumb,
  };
}

import { useEffect, useRef, useState } from 'react';
import { Volume2, Youtube } from 'lucide-react';
import type { PlaybackState, TrackMetadata } from '../../types';
import { computeExpectedPosition } from '../../utils/syncClock';

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead: boolean) => void;
  getCurrentTime: () => number;
  getPlayerState: () => number;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        el: HTMLElement | string,
        opts: {
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;
function loadYouTubeIframeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(script);
  });
  return ytApiPromise;
}

interface YouTubeSyncPlayerProps {
  track: TrackMetadata;
  isHost: boolean;
  clockOffsetMs: number;
  playbackState: PlaybackState | null;
  onHostBroadcast: (next: {
    currentTrackId: string | null;
    isPlaying: boolean;
    playbackPosition: number;
  }) => Promise<void>;
  onHostTick: (pos: number, trackId: string, isPlaying: boolean) => void;
  onTrackEnded: () => void;
}

export function YouTubeSyncPlayer({
  track,
  isHost,
  clockOffsetMs,
  playbackState,
  onHostBroadcast,
  onHostTick,
  onTrackEnded,
}: YouTubeSyncPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [ready, setReady] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);

  const rawPath = track.storagePath || '';
  const isPlaylist = rawPath.startsWith('youtube-playlist:');
  const targetId = rawPath.replace(/^youtube-playlist:/, '').replace(/^youtube:/, '');

  const playbackStateRef = useRef(playbackState);
  playbackStateRef.current = playbackState;
  const clockOffsetRef = useRef(clockOffsetMs);
  clockOffsetRef.current = clockOffsetMs;
  const onHostBroadcastRef = useRef(onHostBroadcast);
  onHostBroadcastRef.current = onHostBroadcast;
  const onTrackEndedRef = useRef(onTrackEnded);
  onTrackEndedRef.current = onTrackEnded;

  // Initialize YouTube IFrame Player for the current video or playlist
  useEffect(() => {
    if (!targetId) return;
    let cancelled = false;
    setReady(false);

    void loadYouTubeIframeApi().then(() => {
      if (cancelled || !containerRef.current || !window.YT?.Player) return;
      containerRef.current.innerHTML = '';
      const target = document.createElement('div');
      containerRef.current.appendChild(target);

      const playerVars: Record<string, number | string> = {
        autoplay: 1,
        playsinline: 1,
        rel: 0,
        modestbranding: 1,
        controls: isHost ? 1 : 0,
      };
      if (isPlaylist) {
        playerVars.listType = 'playlist';
        playerVars.list = targetId;
      }

      playerRef.current = new window.YT.Player(target, {
        ...(isPlaylist ? {} : { videoId: targetId }),
        playerVars,
        events: {
          onReady: () => {
            if (cancelled) return;
            setReady(true);
            const st = playbackStateRef.current;
            if (st?.isPlaying) {
              const exp = computeExpectedPosition(
                st.playbackPosition,
                true,
                st.serverTimestamp,
                clockOffsetRef.current
              );
              playerRef.current?.seekTo(exp, true);
              if (!isHost) {
                // Start muted on mobile listeners if needed so playback starts immediately, then offer Unmute
                playerRef.current?.playVideo();
                window.setTimeout(() => {
                  const state = playerRef.current?.getPlayerState();
                  if (state !== 1 && state !== 3) {
                    playerRef.current?.mute();
                    playerRef.current?.playVideo();
                    setNeedsTap(true);
                  }
                }, 500);
              } else {
                playerRef.current?.playVideo();
              }
            }
          },
          onStateChange: (ev) => {
            if (!isHost) return;
            const YTState = window.YT?.PlayerState;
            const p = playerRef.current;
            if (!YTState || !p) return;
            if (ev.data === YTState.ENDED) {
              onTrackEndedRef.current();
            } else if (ev.data === YTState.PLAYING) {
              void onHostBroadcastRef.current({
                currentTrackId: track.id,
                isPlaying: true,
                playbackPosition: p.getCurrentTime(),
              });
            } else if (ev.data === YTState.PAUSED) {
              void onHostBroadcastRef.current({
                currentTrackId: track.id,
                isPlaying: false,
                playbackPosition: p.getCurrentTime(),
              });
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [targetId, isPlaylist, isHost, track.id]);

  // Host 1s tick while YouTube is playing
  useEffect(() => {
    if (!isHost || !ready) return;
    const id = window.setInterval(() => {
      const p = playerRef.current;
      const YTState = window.YT?.PlayerState;
      if (p && YTState && p.getPlayerState() === YTState.PLAYING) {
        onHostTick(p.getCurrentTime(), track.id, true);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [isHost, ready, track.id, onHostTick]);

  // Listener sync to host's YouTube state
  useEffect(() => {
    if (isHost || !ready || !playbackState || playbackState.currentTrackId !== track.id) {
      return;
    }
    const p = playerRef.current;
    const YTState = window.YT?.PlayerState;
    if (!p || !YTState) return;

    const expected = computeExpectedPosition(
      playbackState.playbackPosition,
      playbackState.isPlaying,
      playbackState.serverTimestamp,
      clockOffsetMs
    );
    const actual = p.getCurrentTime();
    if (Math.abs(expected - actual) > 0.45) {
      p.seekTo(expected, true);
    }

    const ytState = p.getPlayerState();
    if (playbackState.isPlaying && ytState !== YTState.PLAYING && ytState !== 3) {
      p.playVideo();
      window.setTimeout(() => {
        const s = playerRef.current?.getPlayerState();
        if (s !== YTState.PLAYING && s !== 3) {
          playerRef.current?.mute();
          playerRef.current?.playVideo();
          setNeedsTap(true);
        } else {
          setNeedsTap(false);
        }
      }, 600);
    } else if (!playbackState.isPlaying && ytState === YTState.PLAYING) {
      p.pauseVideo();
      setNeedsTap(false);
    }
  }, [isHost, ready, playbackState, track.id, clockOffsetMs]);

  return (
    <div className="surface-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <Youtube className="w-4 h-4 text-[#85858b] shrink-0" strokeWidth={1.5} />
          <div className="min-w-0">
            <div className="text-sm font-medium text-[#ededed] truncate">{track.title}</div>
            <div className="text-xs text-[#85858b] truncate">
              {track.artist} · {isHost ? 'Host controls active' : 'Synced to host'}
            </div>
          </div>
        </div>

        {needsTap && (
          <button
            onClick={() => {
              playerRef.current?.unMute();
              playerRef.current?.playVideo();
              setNeedsTap(false);
            }}
            className="h-8 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] shrink-0 transition-colors duration-150"
          >
            <Volume2 className="w-4 h-4" strokeWidth={1.5} />
            <span>Enable YouTube audio</span>
          </button>
        )}
      </div>

      <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-[#ededed]/8">
        <div ref={containerRef} className="w-full h-full [&>iframe]:w-full [&>iframe]:h-full" />
      </div>
    </div>
  );
}

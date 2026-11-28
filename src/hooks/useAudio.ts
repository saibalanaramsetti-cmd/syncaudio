import { useCallback, useEffect, useRef, useState } from 'react';
import type { RepeatMode, TrackMetadata } from '../types';
import { getLocalAudioBlob, recordRecentlyPlayed } from '../services/storage';

export interface UseAudioOptions {
  onTrackEnded?: () => void;
}

export function useAudio(options: UseAudioOptions = {}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [currentTrack, setCurrentTrack] = useState<TrackMetadata | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState<number>(() => {
    const saved = localStorage.getItem('synctune_volume');
    return saved ? Math.min(1, Math.max(0, Number(saved))) : 0.85;
  });
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [audioError, setAudioError] = useState<string | null>(null);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);

  const onTrackEndedRef = useRef(options.onTrackEnded);
  onTrackEndedRef.current = options.onTrackEnded;

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audio.volume = volume;
    audio.setAttribute('playsinline', 'true');
    audio.style.display = 'none';
    document.body.appendChild(audio);
    audioRef.current = audio;

    if ('mediaSession' in navigator) {
      try {
        navigator.mediaSession.setActionHandler('play', () => {
          void audio.play().catch(() => {});
        });
        navigator.mediaSession.setActionHandler('pause', () => {
          audio.pause();
        });
      } catch {
        // Ignore unsupported mediaSession handlers
      }
    }

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const handleDurationChange = () =>
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    const handlePlay = () => {
      setIsPlaying(true);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'playing';
      }
    };
    const handlePause = () => {
      setIsPlaying(false);
      if ('mediaSession' in navigator) {
        navigator.mediaSession.playbackState = 'paused';
      }
    };
    const handleEnded = () => {
      setIsPlaying(false);
      onTrackEndedRef.current?.();
    };
    const handleError = () => {
      setIsLoadingAudio(false);
      setIsPlaying(false);
      setAudioError('Unable to play audio source. Check network or re-import the file.');
    };
    const handleCanPlay = () => setIsLoadingAudio(false);

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('durationchange', handleDurationChange);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);
    audio.addEventListener('canplay', handleCanPlay);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('durationchange', handleDurationChange);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.removeEventListener('canplay', handleCanPlay);
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
      if (audio.parentNode) {
        audio.parentNode.removeChild(audio);
      }
    };
  }, []);

  const setVolume = useCallback((nextVol: number) => {
    const clamped = Math.min(1, Math.max(0, nextVol));
    setVolumeState(clamped);
    localStorage.setItem('synctune_volume', String(clamped));
    if (audioRef.current) {
      audioRef.current.volume = clamped;
    }
  }, []);

  const loadSource = useCallback(
    async (
      track: TrackMetadata,
      sourceUrl?: string,
      autoplay = false,
      startPosition = 0
    ): Promise<boolean> => {
      const audio = audioRef.current;
      if (!audio) return false;

      setAudioError(null);
      setIsLoadingAudio(true);

      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }

      let resolvedUrl = sourceUrl;
      if (!resolvedUrl && track.source === 'local') {
        const blob = await getLocalAudioBlob(track.id);
        if (!blob) {
          setIsLoadingAudio(false);
          setAudioError(
            `"${track.title}" is not cached in browser storage anymore. Please re-import the MP3.`
          );
          return false;
        }
        resolvedUrl = URL.createObjectURL(blob);
        objectUrlRef.current = resolvedUrl;
      }

      if (!resolvedUrl) {
        setIsLoadingAudio(false);
        setAudioError('No playable audio URL available for this track.');
        return false;
      }

      setCurrentTrack(track);
      audio.src = resolvedUrl;
      audio.load();

      // Wait for metadata before seeking on mobile browsers so startPosition isn't ignored
      if (startPosition > 0) {
        await new Promise<void>((resolve) => {
          if (audio.readyState >= 1) {
            audio.currentTime = startPosition;
            resolve();
            return;
          }
          const onMeta = () => {
            audio.removeEventListener('loadedmetadata', onMeta);
            audio.removeEventListener('error', onErr);
            audio.currentTime = startPosition;
            resolve();
          };
          const onErr = () => {
            audio.removeEventListener('loadedmetadata', onMeta);
            audio.removeEventListener('error', onErr);
            resolve();
          };
          audio.addEventListener('loadedmetadata', onMeta);
          audio.addEventListener('error', onErr);
        });
      }

      const mode =
        track.source === 'supabase'
          ? 'online'
          : track.source === 'lan'
            ? 'offline-group'
            : 'offline-personal';
      void recordRecentlyPlayed(track.id, mode).catch(() => {});

      if (autoplay) {
        try {
          await audio.play();
          setAutoplayBlocked(false);
        } catch {
          // Browser autoplay policy may require user gesture on mobile
          setIsPlaying(false);
          setAutoplayBlocked(true);
        }
      } else {
        setAutoplayBlocked(false);
      }

      // Register Media Session metadata so OS/mobile keeps audio playing across tab switches
      if ('mediaSession' in navigator) {
        try {
          navigator.mediaSession.metadata = new MediaMetadata({
            title: track.title,
            artist: track.artist,
            album: track.album,
            artwork: track.artworkUrl
              ? [{ src: track.artworkUrl, sizes: '256x256', type: 'image/png' }]
              : [],
          });
        } catch {
          // Ignore MediaMetadata errors on unsupported artwork formats
        }
      }

      setIsLoadingAudio(false);
      return true;
    },
    []
  );

  const play = useCallback(async () => {
    const audio = audioRef.current;
    if (!audio || !audio.src) return;
    setAudioError(null);
    try {
      await audio.play();
      setAutoplayBlocked(false);
    } catch {
      setAutoplayBlocked(true);
      setAudioError('Tap Play / Enable Audio to start playback on this device.');
    }
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const seek = useCallback((seconds: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    const target = Math.max(0, seconds);
    audio.currentTime = target;
    setCurrentTime(target);
  }, []);

  const getActualTime = useCallback(() => {
    return audioRef.current?.currentTime ?? 0;
  }, []);

  const getIsPaused = useCallback(() => {
    return audioRef.current?.paused ?? true;
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    const audio = audioRef.current;
    if (audio && Math.abs(audio.playbackRate - rate) > 0.005) {
      audio.playbackRate = rate;
    }
  }, []);

  /**
   * Call inside a user tap/click (e.g. Join Room) so mobile browsers unlock
   * audio playback for upcoming remote host sync events.
   */
  const unlockAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.src) {
      // Tiny silent WAV data URI to unlock HTMLAudioElement on mobile Chrome/Safari
      audio.src =
        'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
      void audio
        .play()
        .then(() => {
          audio.pause();
          audio.removeAttribute('src');
          setAutoplayBlocked(false);
        })
        .catch(() => {});
    }
  }, []);

  const clearAudio = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setCurrentTrack(null);
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, []);

  return {
    audioRef,
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    shuffle,
    repeat,
    audioError,
    autoplayBlocked,
    isLoadingAudio,
    setShuffle,
    setRepeat,
    setVolume,
    loadSource,
    play,
    pause,
    seek,
    getActualTime,
    getIsPaused,
    setPlaybackRate,
    unlockAudio,
    clearAudio,
  };
}

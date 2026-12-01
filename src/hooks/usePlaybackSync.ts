import { useCallback, useEffect, useRef, useState } from 'react';
import type { PlaybackState, TrackMetadata } from '../types';
import {
  computeExpectedPosition,
  evaluateSpeakerDrift,
} from '../utils/syncClock';

interface UsePlaybackSyncParams {
  isHost: boolean;
  clockOffsetMs: number;
  playbackState: PlaybackState | null;
  resolveTrackAndUrl: (
    trackId: string
  ) => Promise<{ track: TrackMetadata; url: string } | null>;
  loadSource: (
    track: TrackMetadata,
    sourceUrl?: string,
    autoplay?: boolean,
    startPosition?: number
  ) => Promise<boolean>;
  play: () => Promise<void>;
  pause: () => void;
  seek: (seconds: number) => void;
  getActualTime: () => number;
  getIsPaused: () => boolean;
  setPlaybackRate?: (rate: number) => void;
}

export function usePlaybackSync(params: UsePlaybackSyncParams) {
  const {
    isHost,
    clockOffsetMs,
    playbackState,
    resolveTrackAndUrl,
    loadSource,
    play,
    pause,
    seek,
    getActualTime,
    getIsPaused,
    setPlaybackRate,
  } = params;

  const lastAppliedVersionRef = useRef<number>(0);
  const loadedTrackIdRef = useRef<string | null>(null);
  const isYoutubeActiveRef = useRef<boolean>(false);
  const [lastDriftMs, setLastDriftMs] = useState<number>(0);
  const [syncStatusText, setSyncStatusText] = useState<string>('Idle');

  const resolvedIsYoutube = (trackId: string) =>
    isYoutubeActiveRef.current && loadedTrackIdRef.current === trackId;

  const applyRemoteState = useCallback(
    async (state: PlaybackState, forceSeek = false) => {
      if (!state.currentTrackId) {
        setSyncStatusText('Waiting for host to select a track');
        return;
      }

      const expectedPos = computeExpectedPosition(
        state.playbackPosition,
        state.isPlaying,
        state.serverTimestamp,
        clockOffsetMs
      );

      if (loadedTrackIdRef.current !== state.currentTrackId) {
        setSyncStatusText('Loading synced track...');
        const resolved = await resolveTrackAndUrl(state.currentTrackId);
        if (!resolved) {
          setSyncStatusText('Track unavailable');
          return;
        }
        loadedTrackIdRef.current = state.currentTrackId;
        isYoutubeActiveRef.current = resolved.track.source === 'youtube';
        if (resolved.track.source === 'youtube') {
          pause();
          lastAppliedVersionRef.current = state.playbackVersion;
          setSyncStatusText(state.isPlaying ? 'YouTube Synced' : 'YouTube Paused');
          return;
        }
        await loadSource(resolved.track, resolved.url, state.isPlaying, expectedPos);
        lastAppliedVersionRef.current = state.playbackVersion;
        setSyncStatusText(state.isPlaying ? 'Synced' : 'Paused by host');
        return;
      }

      if (resolvedIsYoutube(state.currentTrackId)) {
        return;
      }

      if (isHost && !forceSeek && state.playbackVersion <= lastAppliedVersionRef.current) {
        return;
      }
      lastAppliedVersionRef.current = state.playbackVersion;

      const actualPos = getActualTime();
      const ev = evaluateSpeakerDrift(actualPos, expectedPos);
      setLastDriftMs(Math.round(ev.driftSeconds * 1000));

      const isScreenHidden = document.visibilityState === 'hidden';
      if (forceSeek || (ev.action === 'seek' && (!isScreenHidden || Math.abs(ev.driftSeconds) > 1.5))) {
        setPlaybackRate?.(1.0);
        seek(expectedPos);
      } else {
        setPlaybackRate?.(ev.playbackRate);
      }

      const paused = getIsPaused();
      if (state.isPlaying && paused) {
        await play();
        setSyncStatusText('Synced');
      } else if (!state.isPlaying && !paused) {
        setPlaybackRate?.(1.0);
        pause();
        setSyncStatusText('Paused by host');
      } else {
        setSyncStatusText(state.isPlaying ? 'Synced' : 'Paused');
      }
    },
    [
      clockOffsetMs,
      getActualTime,
      getIsPaused,
      isHost,
      loadSource,
      pause,
      play,
      resolveTrackAndUrl,
      seek,
      setPlaybackRate,
    ]
  );

  useEffect(() => {
    if (!playbackState) return;
    void applyRemoteState(playbackState);
  }, [playbackState, applyRemoteState]);

  // Tight 1.5s speaker-array drift check (smoothly nudges 0.97x/1.03x if 60-350ms off)
  useEffect(() => {
    if (!playbackState || isHost) return;

    const checkDrift = () => {
      if (
        !playbackState.isPlaying ||
        !playbackState.currentTrackId ||
        isYoutubeActiveRef.current
      )
        return;
      const expected = computeExpectedPosition(
        playbackState.playbackPosition,
        true,
        playbackState.serverTimestamp,
        clockOffsetMs
      );
      const actual = getActualTime();
      const ev = evaluateSpeakerDrift(actual, expected);
      setLastDriftMs(Math.round(ev.driftSeconds * 1000));
      if (ev.action === 'seek') {
        setPlaybackRate?.(1.0);
        seek(expected);
      } else {
        setPlaybackRate?.(ev.playbackRate);
      }
    };

    const intervalId = window.setInterval(checkDrift, 1500);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void applyRemoteState(playbackState, true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      clearInterval(intervalId);
      setPlaybackRate?.(1.0);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    playbackState,
    isHost,
    clockOffsetMs,
    getActualTime,
    seek,
    setPlaybackRate,
    applyRemoteState,
  ]);

  const resyncNow = useCallback(() => {
    if (playbackState) {
      if (playbackState.isPlaying && !isYoutubeActiveRef.current) {
        void play();
      }
      void applyRemoteState(playbackState, true);
    }
  }, [playbackState, applyRemoteState, play]);

  return {
    lastDriftMs,
    syncStatusText,
    resyncNow,
    resetLoadedTrack: () => {
      loadedTrackIdRef.current = null;
    },
  };
}

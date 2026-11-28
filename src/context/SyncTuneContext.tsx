import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { ConnectionStatus, LocalIdentity, ToastNotification } from '../types';
import {
  clearAllLocalData,
  getOrCreateIdentity,
  updateDisplayName as persistDisplayName,
} from '../services/storage';
import { useAudio } from '../hooks/useAudio';
import { useRoom } from '../hooks/useRoom';
import { usePlaybackSync } from '../hooks/usePlaybackSync';
import { safeRandomUUID } from '../utils/roomCode';

interface SyncTuneContextValue {
  identity: LocalIdentity;
  setDisplayName: (name: string) => void;
  resetLocalData: () => Promise<void>;
  connectionStatus: ConnectionStatus;
  toasts: ToastNotification[];
  pushToast: (toast: Omit<ToastNotification, 'id'>) => void;
  dismissToast: (id: string) => void;
  audio: ReturnType<typeof useAudio>;
  room: ReturnType<typeof useRoom>;
  onlineSync: ReturnType<typeof usePlaybackSync>;
  pwaInstallPrompt: BeforeInstallPromptEvent | null;
  triggerPwaInstall: () => Promise<boolean>;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const SyncTuneContext = createContext<SyncTuneContextValue | null>(null);

export function SyncTuneProvider({ children }: { children: React.ReactNode }) {
  const [identity, setIdentity] = useState<LocalIdentity>(() => getOrCreateIdentity());
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>(() =>
    navigator.onLine ? 'online' : 'offline'
  );
  const [toasts, setToasts] = useState<ToastNotification[]>([]);
  const [pwaInstallPrompt, setPwaInstallPrompt] = useState<BeforeInstallPromptEvent | null>(
    null
  );

  const pushToast = useCallback((toast: Omit<ToastNotification, 'id'>) => {
    const id = safeRandomUUID();
    setToasts((prev) => [...prev, { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleTrackEndedRef = React.useRef<() => void>(() => {});
  const audio = useAudio({
    onTrackEnded: () => handleTrackEndedRef.current(),
  });
  const room = useRoom(identity.participantId, identity.displayName || 'Guest', () => {
    audio.clearAudio();
    pushToast({
      type: 'info',
      title: 'Room Closed',
      message: 'The host ended the listening session.',
    });
  });

  const isOnlineHost = Boolean(room.credentials?.isHost);
  const onlineSync = usePlaybackSync({
    isHost: isOnlineHost,
    clockOffsetMs: room.clockOffsetMs,
    playbackState: room.credentials ? room.playbackState : null,
    resolveTrackAndUrl: room.resolveTrackAndUrl,
    loadSource: audio.loadSource,
    play: audio.play,
    pause: audio.pause,
    seek: audio.seek,
    getActualTime: audio.getActualTime,
    getIsPaused: audio.getIsPaused,
    setPlaybackRate: audio.setPlaybackRate,
  });

  useEffect(() => {
    handleTrackEndedRef.current = () => {
      if (!isOnlineHost || !room.credentials || room.queue.length === 0) return;
      const currentId = room.playbackState?.currentTrackId ?? audio.currentTrack?.id;
      const idx = room.queue.findIndex((q) => q.trackId === currentId);
      const nextIdx = idx + 1;
      if (nextIdx >= 0 && nextIdx < room.queue.length) {
        const nextItem = room.queue[nextIdx];
        onlineSync.resetLoadedTrack();
        void room.broadcastPlayback({
          currentTrackId: nextItem.trackId,
          isPlaying: true,
          playbackPosition: 0,
        });
      }
    };
  }, [
    isOnlineHost,
    room,
    audio.currentTrack?.id,
    onlineSync,
  ]);

  const sendHostTick = room.sendHostTick;
  useEffect(() => {
    if (!room.credentials || !isOnlineHost || !audio.isPlaying || !audio.currentTrack) return;
    const id = window.setInterval(() => {
      sendHostTick(audio.getActualTime(), audio.currentTrack?.id ?? null, true);
    }, 1000);
    return () => clearInterval(id);
  }, [room.credentials, isOnlineHost, audio.isPlaying, audio.currentTrack, audio.getActualTime, sendHostTick]);

  useEffect(() => {
    const onOnline = () => {
      setConnectionStatus('online');
      pushToast({
        type: 'success',
        title: 'Back Online',
        message: 'Internet connection restored.',
      });
    };
    const onOffline = () => {
      setConnectionStatus('offline');
      pushToast({
        type: 'warning',
        title: 'Connection Lost',
        message: 'Waiting for internet connection to reconnect.',
      });
    };
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setPwaInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, [pushToast]);

  const setDisplayName = useCallback(
    (name: string) => {
      const updated = persistDisplayName(name);
      setIdentity(updated);
      pushToast({
        type: 'success',
        title: 'Display Name Updated',
        message: updated.displayName
          ? `You will appear as "${updated.displayName}".`
          : 'Display name cleared.',
      });
    },
    [pushToast]
  );

  const resetLocalData = useCallback(async () => {
    audio.clearAudio();
    await clearAllLocalData();
    const fresh = getOrCreateIdentity();
    setIdentity(fresh);
    pushToast({
      type: 'info',
      title: 'Local Data Cleared',
      message: 'A new anonymous participant ID has been generated.',
    });
  }, [audio, pushToast]);

  const triggerPwaInstall = useCallback(async () => {
    if (!pwaInstallPrompt) return false;
    await pwaInstallPrompt.prompt();
    const choice = await pwaInstallPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setPwaInstallPrompt(null);
      return true;
    }
    return false;
  }, [pwaInstallPrompt]);

  return (
    <SyncTuneContext.Provider
      value={{
        identity,
        setDisplayName,
        resetLocalData,
        connectionStatus,
        toasts,
        pushToast,
        dismissToast,
        audio,
        room,
        onlineSync,
        pwaInstallPrompt,
        triggerPwaInstall,
      }}
    >
      {children}
    </SyncTuneContext.Provider>
  );
}

export function useSyncTune() {
  const ctx = useContext(SyncTuneContext);
  if (!ctx) {
    throw new Error('useSyncTune must be used within SyncTuneProvider');
  }
  return ctx;
}

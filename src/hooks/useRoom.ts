import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  PlaybackState,
  QueueItem,
  RoomCredentials,
  RoomMember,
  TrackMetadata,
} from '../types';
import {
  closeOnlineRoom,
  createOnlineRoom,
  fetchMessages,
  fetchRoomMembers,
  joinOnlineRoom,
  leaveOnlineRoom,
  sendChatMessage,
} from '../services/rooms';
import {
  addYoutubeTrackToRoom,
  fetchRoomQueue,
  getSignedTrackUrl,
  removeQueueItem,
  uploadRoomTrack,
} from '../services/tracks';
import {
  calibrateServerClockOffset,
  fetchPlaybackState,
  updateHostPlaybackState,
} from '../services/playback';
import { getRoomScopedSupabase, isSupabaseConfigured } from '../services/supabase';
import { getSavedRoomCredentials, saveRoomCredentials } from '../services/storage';

export function useRoom(
  participantId: string,
  displayName: string,
  onRoomClosed?: () => void
) {
  const onRoomClosedRef = useRef(onRoomClosed);
  onRoomClosedRef.current = onRoomClosed;
  const [credentials, setCredentials] = useState<RoomCredentials | null>(() =>
    getSavedRoomCredentials()
  );
  const [members, setMembers] = useState<RoomMember[]>([]);
  const [queue, setQueue] = useState<QueueItem[]>([]);
  const [playbackState, setPlaybackState] = useState<PlaybackState | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [clockOffsetMs, setClockOffsetMs] = useState<number>(0);
  const [isConnecting, setIsConnecting] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const playbackStateRef = useRef<PlaybackState | null>(null);
  playbackStateRef.current = playbackState;
  const channelRef = useRef<ReturnType<ReturnType<typeof getRoomScopedSupabase>['channel']> | null>(
    null
  );
  const bestPingRttRef = useRef<number>(Infinity);
  const signedUrlCacheRef = useRef<Map<string, { url: string; expiresAt: number }>>(
    new Map()
  );

  const refreshAll = useCallback(async (creds: RoomCredentials) => {
    const [m, q, p, msg, offset] = await Promise.all([
      fetchRoomMembers(creds),
      fetchRoomQueue(creds),
      fetchPlaybackState(creds),
      fetchMessages(creds),
      calibrateServerClockOffset().catch(() => 0),
    ]);
    setMembers(m);
    setQueue(q);
    setPlaybackState(p);
    setMessages(msg);
    if (bestPingRttRef.current === Infinity) {
      setClockOffsetMs(offset);
    }
  }, []);

  // Subscribe to Supabase Realtime when inside an online room
  useEffect(() => {
    if (!credentials || !isSupabaseConfigured) return;

    let cancelled = false;
    setIsConnecting(true);
    setRoomError(null);

    void refreshAll(credentials)
      .catch((err) => {
        if (!cancelled) {
          setRoomError(err instanceof Error ? err.message : 'Failed to load room.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsConnecting(false);
      });

    const scoped = getRoomScopedSupabase(credentials.inviteToken, credentials.hostToken);
    const channel = scoped
      .channel(`room:${credentials.roomId}`, {
        config: { broadcast: { self: false } },
      })
      // Instant Realtime Broadcast listeners (bypasses postgres_changes custom-header limitation)
      .on('broadcast', { event: 'playback' }, ({ payload }) => {
        const state = payload as PlaybackState | undefined;
        if (state && state.roomId === credentials.roomId) {
          setPlaybackState(state);
        }
      })
      .on('broadcast', { event: 'request_state' }, () => {
        if (!credentials.isHost) return;
        const current = playbackStateRef.current;
        if (current) {
          void channel.send({
            type: 'broadcast',
            event: 'playback',
            payload: current,
          });
        }
      })
      .on('broadcast', { event: 'sync_ping' }, ({ payload }) => {
        if (!credentials.isHost) return;
        const req = payload as { clientTime?: number; senderId?: string } | undefined;
        if (req?.clientTime && req?.senderId) {
          void channel.send({
            type: 'broadcast',
            event: 'sync_pong',
            payload: {
              senderId: req.senderId,
              clientTime: req.clientTime,
              hostTime: Date.now(),
            },
          });
        }
      })
      .on('broadcast', { event: 'sync_pong' }, ({ payload }) => {
        if (credentials.isHost) return;
        const res = payload as {
          senderId?: string;
          clientTime?: number;
          hostTime?: number;
        } | undefined;
        if (
          res?.senderId === participantId &&
          typeof res.clientTime === 'number' &&
          typeof res.hostTime === 'number'
        ) {
          const now = Date.now();
          const rtt = Math.max(0, now - res.clientTime);
          if (rtt <= bestPingRttRef.current + 15) {
            bestPingRttRef.current = Math.min(bestPingRttRef.current, rtt);
            setClockOffsetMs(res.hostTime + rtt / 2 - now);
          }
        }
      })
      .on('broadcast', { event: 'queue_changed' }, () => {
        void fetchRoomQueue(credentials).then(setQueue).catch(() => {});
      })
      .on('broadcast', { event: 'members_changed' }, () => {
        void fetchRoomMembers(credentials).then(setMembers).catch(() => {});
      })
      .on('broadcast', { event: 'chat_message' }, ({ payload }) => {
        const msg = payload as ChatMessage | undefined;
        if (msg) {
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
        }
      })
      .on('broadcast', { event: 'room_closed' }, () => {
        saveRoomCredentials(null);
        setCredentials(null);
        setMembers([]);
        setQueue([]);
        setPlaybackState(null);
        setMessages([]);
        onRoomClosedRef.current?.();
      })
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'room_members',
          filter: `room_id=eq.${credentials.roomId}`,
        },
        () => {
          void fetchRoomMembers(credentials).then(setMembers).catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'queue',
          filter: `room_id=eq.${credentials.roomId}`,
        },
        () => {
          void fetchRoomQueue(credentials).then(setQueue).catch(() => {});
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'playback_state',
          filter: `room_id=eq.${credentials.roomId}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown> | undefined;
          if (!row) return;
          setPlaybackState({
            roomId: String(row.room_id),
            currentTrackId: (row.current_track_id as string | null) ?? null,
            isPlaying: Boolean(row.is_playing),
            playbackPosition: Number(row.playback_position ?? 0),
            serverTimestamp: new Date(String(row.server_timestamp)).getTime(),
            hostId: String(row.host_id),
            playbackVersion: Number(row.playback_version ?? 1),
          });
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `room_id=eq.${credentials.roomId}`,
        },
        (payload) => {
          const row = payload.new as Record<string, unknown>;
          const msg: ChatMessage = {
            id: String(row.id),
            roomId: String(row.room_id),
            participantId: String(row.participant_id),
            displayName: String(row.display_name),
            content: String(row.content),
            createdAt: String(row.created_at),
          };
          setMessages((prev) =>
            prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]
          );
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED' && !credentials.isHost) {
          void channel.send({
            type: 'broadcast',
            event: 'request_state',
            payload: { senderId: participantId },
          });
          bestPingRttRef.current = Infinity;
          for (let i = 0; i < 4; i++) {
            window.setTimeout(() => {
              void channel.send({
                type: 'broadcast',
                event: 'sync_ping',
                payload: { clientTime: Date.now(), senderId: participantId },
              });
            }, i * 120);
          }
        }
      });

    channelRef.current = channel;

    const pingInterval = !credentials.isHost
      ? window.setInterval(() => {
          void channel.send({
            type: 'broadcast',
            event: 'sync_ping',
            payload: { clientTime: Date.now(), senderId: participantId },
          });
        }, 10000)
      : null;

    return () => {
      cancelled = true;
      if (pingInterval !== null) clearInterval(pingInterval);
      channelRef.current = null;
      void scoped.removeChannel(channel);
    };
  }, [credentials, refreshAll]);

  const createRoom = useCallback(
    async (roomName: string, hostName: string) => {
      setRoomError(null);
      setIsConnecting(true);
      try {
        const { credentials: nextCreds } = await createOnlineRoom({
          roomName,
          hostId: participantId,
          hostDisplayName: hostName || displayName,
        });
        saveRoomCredentials(nextCreds);
        setCredentials(nextCreds);
        return nextCreds;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not create room.';
        setRoomError(msg);
        throw err;
      } finally {
        setIsConnecting(false);
      }
    },
    [participantId, displayName]
  );

  const joinRoom = useCallback(
    async (code: string, joinName: string) => {
      setRoomError(null);
      setIsConnecting(true);
      try {
        const { credentials: nextCreds } = await joinOnlineRoom({
          code,
          participantId,
          displayName: joinName || displayName,
        });
        saveRoomCredentials(nextCreds);
        setCredentials(nextCreds);
        return nextCreds;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Could not join room.';
        setRoomError(msg);
        throw err;
      } finally {
        setIsConnecting(false);
      }
    },
    [participantId, displayName]
  );

  const leaveRoom = useCallback(async () => {
    if (credentials) {
      if (credentials.isHost) {
        await channelRef.current?.send({
          type: 'broadcast',
          event: 'room_closed',
          payload: { roomId: credentials.roomId },
        });
        await closeOnlineRoom(credentials).catch(() => {});
      } else {
        await leaveOnlineRoom(credentials, participantId).catch(() => {});
      }
    }
    saveRoomCredentials(null);
    setCredentials(null);
    setMembers([]);
    setQueue([]);
    setPlaybackState(null);
    setMessages([]);
  }, [credentials, participantId]);

  const uploadTrack = useCallback(
    async (file: File) => {
      if (!credentials) throw new Error('Not connected to an online room.');
      const nextPos = queue.length > 0 ? Math.max(...queue.map((q) => q.position)) + 1 : 0;
      const res = await uploadRoomTrack({
        creds: credentials,
        file,
        participantId,
        displayName: displayName || 'Guest',
        nextPosition: nextPos,
      });
      setQueue((prev) => [...prev, res.queueItem]);
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'queue_changed',
        payload: { trackId: res.track.id },
      });
      return res;
    },
    [credentials, queue, participantId, displayName]
  );

  const addYoutubeTrack = useCallback(
    async (youtubeUrl: string) => {
      if (!credentials) throw new Error('Not connected to an online room.');
      const nextPos = queue.length > 0 ? Math.max(...queue.map((q) => q.position)) + 1 : 0;
      const res = await addYoutubeTrackToRoom({
        creds: credentials,
        youtubeUrl,
        participantId,
        displayName: displayName || 'Guest',
        nextPosition: nextPos,
      });
      setQueue((prev) => [...prev, res.queueItem]);
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'queue_changed',
        payload: { trackId: res.track.id },
      });
      return res;
    },
    [credentials, queue, participantId, displayName]
  );

  const deleteQueueTrack = useCallback(
    async (queueItemId: string) => {
      if (!credentials) return;
      await removeQueueItem(credentials, queueItemId);
      setQueue((prev) => prev.filter((q) => q.id !== queueItemId));
    },
    [credentials]
  );

  const resolveTrackAndUrl = useCallback(
    async (trackId: string): Promise<{ track: TrackMetadata; url: string } | null> => {
      if (!credentials) return null;
      const item = queue.find((q) => q.trackId === trackId);
      if (!item || !item.track.storagePath) return null;

      if (item.track.source === 'youtube') {
        return { track: item.track, url: item.track.storagePath };
      }

      const cached = signedUrlCacheRef.current.get(trackId);
      if (cached && cached.expiresAt > Date.now() + 60_000) {
        return { track: item.track, url: cached.url };
      }

      const url = await getSignedTrackUrl(credentials, item.track.storagePath);
      signedUrlCacheRef.current.set(trackId, {
        url,
        expiresAt: Date.now() + 3500_000,
      });
      return { track: item.track, url };
    },
    [credentials, queue]
  );

  const broadcastPlayback = useCallback(
    async (next: {
      currentTrackId: string | null;
      isPlaying: boolean;
      playbackPosition: number;
    }) => {
      if (!credentials) return;
      const nextVersion = (playbackState?.playbackVersion ?? 1) + 1;
      const nextState: PlaybackState = {
        roomId: credentials.roomId,
        currentTrackId: next.currentTrackId,
        isPlaying: next.isPlaying,
        playbackPosition: next.playbackPosition,
        serverTimestamp: Date.now(),
        hostId: participantId,
        playbackVersion: nextVersion,
      };
      setPlaybackState(nextState);
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'playback',
        payload: nextState,
      });
      await updateHostPlaybackState(credentials, {
        ...next,
        playbackVersion: nextVersion,
      });
    },
    [credentials, playbackState?.playbackVersion, clockOffsetMs, participantId]
  );

  const sendHostTick = useCallback(
    (actualPosition: number, currentTrackId: string | null, isPlaying: boolean) => {
      if (!credentials?.isHost || !currentTrackId) return;
      const tickState: PlaybackState = {
        roomId: credentials.roomId,
        currentTrackId,
        isPlaying,
        playbackPosition: actualPosition,
        serverTimestamp: Date.now(),
        hostId: participantId,
        playbackVersion: playbackState?.playbackVersion ?? 1,
      };
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'playback',
        payload: tickState,
      });
    },
    [credentials, participantId, playbackState?.playbackVersion]
  );

  const sendMessage = useCallback(
    async (content: string) => {
      if (!credentials) return;
      const trimmed = content.trim();
      if (!trimmed) return;
      const localMsg: ChatMessage = {
        id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
        roomId: credentials.roomId,
        participantId,
        displayName: displayName || 'Guest',
        content: trimmed.slice(0, 1000),
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, localMsg]);
      void channelRef.current?.send({
        type: 'broadcast',
        event: 'chat_message',
        payload: localMsg,
      });
      await sendChatMessage(credentials, participantId, displayName || 'Guest', trimmed);
    },
    [credentials, participantId, displayName]
  );

  return {
    credentials,
    members,
    queue,
    playbackState,
    messages,
    clockOffsetMs,
    isConnecting,
    roomError,
    createRoom,
    joinRoom,
    leaveRoom,
    uploadTrack,
    addYoutubeTrack,
    deleteQueueTrack,
    resolveTrackAndUrl,
    broadcastPlayback,
    sendHostTick,
    sendMessage,
  };
}

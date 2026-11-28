import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  Check,
  Copy,
  Crown,
  Link2,
  LogOut,
  Pause,
  Play,
  QrCode,
  Radio,
  RefreshCw,
  SkipBack,
  SkipForward,
  WifiOff,
  X,
} from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { isSupabaseConfigured } from '../services/supabase';
import { buildInviteUrl, normalizeRoomCode } from '../utils/roomCode';
import { DisplayNameModal } from '../components/room/DisplayNameModal';
import { MembersPanel } from '../components/room/MembersPanel';
import { QueuePanel } from '../components/queue/QueuePanel';
import { ChatPanel } from '../components/chat/ChatPanel';
import { YouTubeSyncPlayer } from '../components/player/YouTubeSyncPlayer';

export function OnlineRoom() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    identity,
    setDisplayName,
    connectionStatus,
    room,
    onlineSync: sync,
    audio,
    pushToast,
  } = useSyncTune();

  const [roomNameInput, setRoomNameInput] = useState('Friday Chill Session');
  const [joinCodeInput, setJoinCodeInput] = useState(() =>
    normalizeRoomCode(searchParams.get('code') || '')
  );
  const [isUploading, setIsUploading] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [pendingAction, setPendingAction] = useState<'create' | 'join' | null>(null);

  const isHost = Boolean(room.credentials?.isHost);

  // Auto-open display name prompt if arriving via invite link without a display name
  useEffect(() => {
    const code = searchParams.get('code');
    if (code && !room.credentials) {
      setJoinCodeInput(normalizeRoomCode(code));
      if (!identity.displayName) {
        setPendingAction('join');
      }
    }
  }, [searchParams, room.credentials, identity.displayName]);

  const executeCreate = async (chosenName: string) => {
    try {
      await room.createRoom(roomNameInput || 'SyncTune Room', chosenName);
      pushToast({
        type: 'success',
        title: 'Online Room Created',
        message: 'Share the 6-character code or invitation link with friends.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could Not Create Room',
        message: err instanceof Error ? err.message : 'Unknown error',
      });
    }
  };

  const executeJoin = async (chosenName: string) => {
    audio.unlockAudio();
    try {
      await room.joinRoom(joinCodeInput, chosenName);
      setSearchParams({});
      pushToast({
        type: 'success',
        title: 'Joined Room',
        message: `Connected to room ${joinCodeInput.toUpperCase()}.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could Not Join Room',
        message: err instanceof Error ? err.message : 'Check the 6-character room code.',
      });
    }
  };

  const handleCreateClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (!identity.displayName) {
      setPendingAction('create');
      return;
    }
    void executeCreate(identity.displayName);
  };

  const handleJoinClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCodeInput.length < 6) {
      pushToast({
        type: 'warning',
        title: 'Enter 6-Character Code',
        message: 'Type the 6-character room code shared by the host.',
      });
      return;
    }
    if (!identity.displayName) {
      setPendingAction('join');
      return;
    }
    void executeJoin(identity.displayName);
  };

  const handleUpload = async (file: File) => {
    setIsUploading(true);
    try {
      const { track } = await room.uploadTrack(file);
      pushToast({
        type: 'success',
        title: 'Track Uploaded',
        message: `"${track.title}" added to shared queue.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Upload Failed',
        message: err instanceof Error ? err.message : 'Upload rejected.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleAddYoutube = async (url: string) => {
    try {
      const { track } = await room.addYoutubeTrack(url);
      pushToast({
        type: 'success',
        title: 'YouTube Track Added',
        message: `"${track.title}" added to shared queue.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Invalid YouTube Link',
        message: err instanceof Error ? err.message : 'Could not add YouTube video.',
      });
    }
  };

  const activeQueueItem = room.queue.find(
    (q) => q.trackId === room.playbackState?.currentTrackId
  );
  const activeYoutubeTrack =
    activeQueueItem?.track.source === 'youtube' ? activeQueueItem.track : null;

  const handleHostPlayItem = async (trackId: string) => {
    if (!isHost) return;
    sync.resetLoadedTrack();
    await room.broadcastPlayback({
      currentTrackId: trackId,
      isPlaying: true,
      playbackPosition: 0,
    });
  };

  const handleHostSkip = async (dir: 1 | -1) => {
    if (!isHost || room.queue.length === 0) return;
    const idx = room.queue.findIndex(
      (q) => q.trackId === room.playbackState?.currentTrackId
    );
    const nextIdx =
      idx === -1
        ? 0
        : (idx + dir + room.queue.length) % room.queue.length;
    const target = room.queue[nextIdx];
    if (target) {
      await handleHostPlayItem(target.trackId);
    }
  };

  const handleCopyInvite = async () => {
    if (!room.credentials) return;
    const url = buildInviteUrl(room.credentials.code);
    await navigator.clipboard.writeText(url);
    setCopiedInvite(true);
    setTimeout(() => setCopiedInvite(false), 2000);
    pushToast({
      type: 'success',
      title: 'Invite Link Copied',
      message: 'Friends can open this link to join without an account.',
    });
  };

  const handleOpenQr = async () => {
    if (!room.credentials) return;
    const url = buildInviteUrl(room.credentials.code);
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 240,
        margin: 2,
        color: { dark: '#09090d', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
      setShowQrModal(true);
    } catch {
      pushToast({ type: 'error', title: 'Could not generate QR code' });
    }
  };

  if (connectionStatus === 'offline') {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-3 max-w-xl mx-auto mt-6">
        <WifiOff className="w-10 h-10 text-amber-400 mx-auto" />
        <h2 className="text-xl font-bold">You Are Currently Offline</h2>
        <p className="text-sm text-zinc-400">
          Online Group Listening requires an internet connection to sync with Supabase
          Realtime. Use Offline Music or Hotspot Group Listening while offline.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
            <Radio className="w-6 h-6 text-violet-400" />
            <span>Online Group Listening</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            Real-time synchronized rooms powered by Supabase Realtime &amp; private signed storage.
          </p>
        </div>
      </div>

      {!isSupabaseConfigured && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex gap-3 text-xs text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <div className="font-semibold">Supabase Credentials Not Configured</div>
            <p className="mt-1 text-amber-200/80">
              Copy <code>.env.example</code> to <code>.env</code>, set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, and
              run the SQL migrations in <code>supabase/migrations/</code> to enable online rooms.
            </p>
          </div>
        </div>
      )}

      {!room.credentials ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Create Room */}
          <form
            onSubmit={handleCreateClick}
            className="glass-card rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">Create Online Room</h2>
            <p className="text-xs text-zinc-400">
              Host a private listening session. Only people with your 6-character code and
              invitation token can join.
            </p>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                Room Name
              </label>
              <input
                type="text"
                value={roomNameInput}
                onChange={(e) => setRoomNameInput(e.target.value)}
                maxLength={80}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={!isSupabaseConfigured || room.isConnecting}
              className="w-full py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-sm font-semibold text-white transition"
            >
              {room.isConnecting ? 'Creating Room...' : 'Create Room'}
            </button>
          </form>

          {/* Join Room */}
          <form
            onSubmit={handleJoinClick}
            className="glass-card rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold">Join Online Room</h2>
            <p className="text-xs text-zinc-400">
              Enter the 6-character room code shared by your friend (or open their invite link).
            </p>
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5">
                6-Character Room Code
              </label>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="ABC234"
                maxLength={6}
                required
                className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-sm font-mono uppercase tracking-widest"
              />
            </div>
            <button
              type="submit"
              disabled={!isSupabaseConfigured || room.isConnecting}
              className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 disabled:opacity-40 text-sm font-semibold text-white transition"
            >
              {room.isConnecting ? 'Joining Room...' : 'Join Room'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Room Header */}
          <div className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-white">
                  {room.credentials.roomName}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-violet-500/20 border border-violet-500/30 font-mono text-xs font-bold text-violet-200">
                  {room.credentials.code}
                </span>
                {isHost && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-xs font-semibold text-amber-300">
                    <Crown className="w-3 h-3" />
                    Host Controls Active
                  </span>
                )}
              </div>
              <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-3">
                <span>Sync: {sync.syncStatusText}</span>
                <span>•</span>
                <span>Drift: {sync.lastDriftMs} ms (auto-unison ±40 ms)</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                onClick={() => void handleCopyInvite()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition"
              >
                {copiedInvite ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                <span>{copiedInvite ? 'Copied Link' : 'Copy Invite Link'}</span>
              </button>

              <button
                onClick={() => {
                  void navigator.clipboard.writeText(room.credentials?.code || '');
                  pushToast({ type: 'info', title: 'Room Code Copied' });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-200 transition"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Code</span>
              </button>

              <button
                onClick={() => void handleOpenQr()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-200 transition"
                title="Show QR Code for friends to scan"
              >
                <QrCode className="w-3.5 h-3.5 text-violet-300" />
                <span>QR Code</span>
              </button>

              <button
                onClick={sync.resyncNow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/8 hover:bg-white/12 text-xs font-medium text-zinc-200 transition"
                title="Force re-sync with host clock"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Resync</span>
              </button>

              <button
                onClick={() => {
                  audio.clearAudio();
                  void room.leaveRoom();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-medium text-red-300 transition"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{isHost ? 'End Room' : 'Leave'}</span>
              </button>
            </div>
          </div>

          {/* Mobile / Browser Autoplay Unlock Banner for Listeners */}
          {!isHost && room.playbackState?.isPlaying && !audio.isPlaying && (
            <div className="rounded-2xl bg-violet-600/25 border border-violet-400/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-violet-100">
                <strong>Host is playing music!</strong> Tap the button to allow audio
                playback on your device and sync with the room.
              </div>
              <button
                onClick={sync.resyncNow}
                className="px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-bold text-white shadow-lg shadow-violet-600/30 shrink-0"
              >
                Tap to Enable &amp; Sync Audio
              </button>
            </div>
          )}

          {/* Host Playback Transport Bar */}
          {isHost && (
            <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-zinc-300">
                <span className="font-semibold text-violet-300">Host Transport:</span>{' '}
                Play, pause, seek, or skip to broadcast state to all room participants.
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => void handleHostSkip(-1)}
                  disabled={room.queue.length === 0}
                  className="p-2 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-40"
                  title="Previous Track"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    void room.broadcastPlayback({
                      currentTrackId:
                        room.playbackState?.currentTrackId ??
                        room.queue[0]?.trackId ??
                        null,
                      isPlaying: !audio.isPlaying,
                      playbackPosition: audio.getActualTime(),
                    })
                  }
                  disabled={room.queue.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-xs font-semibold text-white"
                >
                  {audio.isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" />
                      <span>Pause Room</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" />
                      <span>Play Room</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => void handleHostSkip(1)}
                  disabled={room.queue.length === 0}
                  className="p-2 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-40"
                  title="Next Track"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {/* Main Grid: Queue + Members + Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              {activeYoutubeTrack && (
                <YouTubeSyncPlayer
                  track={activeYoutubeTrack}
                  isHost={isHost}
                  clockOffsetMs={room.clockOffsetMs}
                  playbackState={room.playbackState}
                  onHostBroadcast={room.broadcastPlayback}
                  onHostTick={room.sendHostTick}
                  onTrackEnded={() => void handleHostSkip(1)}
                />
              )}
              <QueuePanel
                queue={room.queue}
                currentTrackId={room.playbackState?.currentTrackId ?? null}
                isHost={isHost}
                isUploading={isUploading}
                onUploadFile={(file) => void handleUpload(file)}
                onAddYoutubeUrl={handleAddYoutube}
                onPlayItem={(item) => void handleHostPlayItem(item.trackId)}
                onRemoveItem={(id) => void room.deleteQueueTrack(id)}
              />
            </div>

            <div className="space-y-6">
              <MembersPanel
                members={room.members}
                currentParticipantId={identity.participantId}
              />
              <ChatPanel
                messages={room.messages}
                currentParticipantId={identity.participantId}
                onSendMessage={room.sendMessage}
              />
            </div>
          </div>
        </div>
      )}

      <DisplayNameModal
        isOpen={pendingAction !== null}
        initialName={identity.displayName}
        actionLabel={pendingAction === 'create' ? 'Create Room' : 'Join Room'}
        onClose={() => setPendingAction(null)}
        onConfirm={(name) => {
          setDisplayName(name);
          const action = pendingAction;
          setPendingAction(null);
          if (action === 'create') void executeCreate(name);
          if (action === 'join') void executeJoin(name);
        }}
      />

      {/* QR Code Join Modal */}
      {showQrModal && room.credentials && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowQrModal(false)}
        >
          <div
            className="glass-card rounded-2xl max-w-xs w-full p-6 text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Scan to Join Room</h3>
              <button
                onClick={() => setShowQrModal(false)}
                className="text-zinc-400 hover:text-zinc-200 p-1"
                aria-label="Close QR modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {qrDataUrl && (
              <div className="bg-white p-3 rounded-2xl inline-block mx-auto shadow-lg">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for room ${room.credentials.code}`}
                  className="w-48 h-48"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs text-zinc-400">Or enter 6-character code:</div>
              <div className="font-mono text-2xl font-extrabold tracking-widest text-violet-300">
                {room.credentials.code}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

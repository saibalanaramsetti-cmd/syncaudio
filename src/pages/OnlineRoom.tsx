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

  const [roomNameInput, setRoomNameInput] = useState('Weekend session');
  const [joinCodeInput, setJoinCodeInput] = useState(() =>
    normalizeRoomCode(searchParams.get('code') || '')
  );
  const [isUploading, setIsUploading] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [pendingAction, setPendingAction] = useState<'create' | 'join' | null>(null);

  const isHost = Boolean(room.credentials?.isHost);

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
      await room.createRoom(roomNameInput || 'SyncTune room', chosenName);
      pushToast({
        type: 'success',
        title: 'Online room created',
        message: 'Share the 6-character code or QR code with friends.',
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not create room',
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
        title: 'Joined room',
        message: `Connected to room ${joinCodeInput.toUpperCase()}.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Could not join room',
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
        title: 'Enter 6-character code',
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
        title: 'Track uploaded',
        message: `"${track.title}" added to shared queue.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Upload failed',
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
        title: 'YouTube track added',
        message: `"${track.title}" added to shared queue.`,
      });
    } catch (err) {
      pushToast({
        type: 'error',
        title: 'Invalid YouTube link',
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
      idx === -1 ? 0 : (idx + dir + room.queue.length) % room.queue.length;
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
      title: 'Invite link copied',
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
        color: { dark: '#141415', light: '#ffffff' },
      });
      setQrDataUrl(dataUrl);
      setShowQrModal(true);
    } catch {
      pushToast({ type: 'error', title: 'Could not generate QR code' });
    }
  };

  if (connectionStatus === 'offline') {
    return (
      <div className="surface-card rounded-2xl p-8 text-center space-y-3 max-w-xl mx-auto mt-6">
        <WifiOff className="w-8 h-8 text-[#85858b] mx-auto" strokeWidth={1.5} />
        <h2 className="text-lg font-medium text-[#ededed]">You are currently offline</h2>
        <p className="text-sm text-[#a1a1a6]">
          Online room listening requires an internet connection to sync playback across
          devices.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededed] flex items-center gap-2.5">
          <Radio className="w-5 h-5 text-[#85858b]" strokeWidth={1.5} />
          <span>Online room</span>
        </h1>
        <p className="text-sm text-[#a1a1a6] mt-1">
          Synchronized playback, shared queue, and room chat
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div className="surface-card rounded-2xl p-4 flex gap-3 text-xs text-[#e5a04d]">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
          <div>
            <div className="font-medium">Supabase credentials not configured</div>
            <p className="mt-1 text-[#a1a1a6]">
              Copy <code>.env.example</code> to <code>.env</code>, set{' '}
              <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, and
              run the SQL migrations in <code>supabase/migrations/</code>.
            </p>
          </div>
        </div>
      )}

      {!room.credentials ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Create Room */}
          <form
            onSubmit={handleCreateClick}
            className="surface-card rounded-2xl p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-medium text-[#ededed]">Create online room</h2>
              <p className="text-xs text-[#a1a1a6]">
                Host a private session with a 6-character code and QR invite.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#a1a1a6] mb-1.5">
                Room name
              </label>
              <input
                type="text"
                value={roomNameInput}
                onChange={(e) => setRoomNameInput(e.target.value)}
                maxLength={80}
                required
                className="w-full h-10 px-3.5 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-sm text-[#ededed]"
              />
            </div>
            <button
              type="submit"
              disabled={!isSupabaseConfigured || room.isConnecting}
              className="w-full h-10 rounded-lg bg-[#ededed] hover:bg-white disabled:opacity-40 text-xs font-medium text-[#141415] transition-colors duration-150"
            >
              {room.isConnecting ? 'Creating room' : 'Create room'}
            </button>
          </form>

          {/* Join Room */}
          <form
            onSubmit={handleJoinClick}
            className="surface-card rounded-2xl p-6 space-y-4"
          >
            <div className="space-y-1">
              <h2 className="text-base font-medium text-[#ededed]">Join online room</h2>
              <p className="text-xs text-[#a1a1a6]">
                Enter the 6-character room code shared by the host.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#a1a1a6] mb-1.5">
                6-character room code
              </label>
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(normalizeRoomCode(e.target.value))}
                placeholder="ABC234"
                maxLength={6}
                required
                className="w-full h-10 px-3.5 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-sm font-mono uppercase tracking-widest text-[#ededed]"
              />
            </div>
            <button
              type="submit"
              disabled={!isSupabaseConfigured || room.isConnecting}
              className="w-full h-10 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 disabled:opacity-40 text-xs font-medium text-[#ededed] transition-colors duration-150"
            >
              {room.isConnecting ? 'Joining room' : 'Join room'}
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Room Header */}
          <div className="surface-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                <h2 className="text-lg font-medium text-[#ededed]">
                  {room.credentials.roomName}
                </h2>
                <span className="font-mono text-xs font-medium text-[#e5a04d] tabular-nums">
                  {room.credentials.code}
                </span>
                {isHost && (
                  <span className="inline-flex items-center gap-1 text-xs font-mono text-[#a1a1a6]">
                    <Crown className="w-3.5 h-3.5 text-[#e5a04d]" strokeWidth={1.5} />
                    <span>Host</span>
                  </span>
                )}
              </div>
              <div className="text-xs font-mono text-[#85858b] flex flex-wrap items-center gap-3 tabular-nums">
                <span>{sync.syncStatusText}</span>
                <span>·</span>
                <span>Drift {sync.lastDriftMs} ms</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => void handleCopyInvite()}
                className="h-9 px-3.5 inline-flex items-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] transition-colors duration-150"
              >
                {copiedInvite ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} />
                ) : (
                  <Link2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                )}
                <span>{copiedInvite ? 'Copied' : 'Copy invite'}</span>
              </button>

              <button
                onClick={() => {
                  void navigator.clipboard.writeText(room.credentials?.code || '');
                  pushToast({ type: 'info', title: 'Room code copied' });
                }}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150"
              >
                <Copy className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                <span>Code</span>
              </button>

              <button
                onClick={() => void handleOpenQr()}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150"
                title="Show QR Code for friends to scan"
              >
                <QrCode className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                <span>QR code</span>
              </button>

              <button
                onClick={sync.resyncNow}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150"
                title="Force re-sync with host clock"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#85858b]" strokeWidth={1.5} />
                <span>Resync</span>
              </button>

              <button
                onClick={() => {
                  audio.clearAudio();
                  void room.leaveRoom();
                }}
                className="h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-[#232325] hover:bg-[#e5484d]/15 border border-[#ededed]/8 hover:border-[#e5484d]/30 text-xs font-medium text-[#e5484d] transition-colors duration-150"
              >
                <LogOut className="w-3.5 h-3.5" strokeWidth={1.5} />
                <span>{isHost ? 'End room' : 'Leave'}</span>
              </button>
            </div>
          </div>

          {/* Mobile / Browser Autoplay Unlock Banner for Listeners */}
          {!isHost && room.playbackState?.isPlaying && !audio.isPlaying && !activeYoutubeTrack && (
            <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[#e5a04d]/30">
              <div className="text-xs sm:text-sm text-[#ededed]">
                Host is playing audio. Tap to enable playback and sync on this device.
              </div>
              <button
                onClick={sync.resyncNow}
                className="h-9 px-4 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] shrink-0 transition-colors duration-150"
              >
                Enable &amp; sync audio
              </button>
            </div>
          )}

          {/* Host Playback Transport Bar */}
          {isHost && (
            <div className="surface-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#a1a1a6]">
                <span className="font-medium text-[#ededed]">Host transport:</span> Play,
                pause, seek, or skip to broadcast state to all listeners.
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => void handleHostSkip(-1)}
                  disabled={room.queue.length === 0}
                  className="h-9 w-9 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 disabled:opacity-40 flex items-center justify-center transition-colors duration-150"
                  title="Previous track"
                >
                  <SkipBack className="w-4 h-4 text-[#ededed]" strokeWidth={1.5} />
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
                  className="h-9 px-4 inline-flex items-center gap-1.5 rounded-lg bg-[#ededed] hover:bg-white disabled:opacity-40 text-xs font-medium text-[#141415] transition-colors duration-150"
                >
                  {audio.isPlaying ? (
                    <>
                      <Pause className="w-4 h-4" strokeWidth={1.5} />
                      <span>Pause room</span>
                    </>
                  ) : (
                    <>
                      <Play className="w-4 h-4" strokeWidth={1.5} />
                      <span>Play room</span>
                    </>
                  )}
                </button>
                <button
                  onClick={() => void handleHostSkip(1)}
                  disabled={room.queue.length === 0}
                  className="h-9 w-9 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 disabled:opacity-40 flex items-center justify-center transition-colors duration-150"
                  title="Next track"
                >
                  <SkipForward className="w-4 h-4 text-[#ededed]" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          )}

          {/* Main Grid: Queue + Members + Chat */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-8 space-y-5">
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

            <div className="lg:col-span-4 space-y-5">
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
        actionLabel={pendingAction === 'create' ? 'Create room' : 'Join room'}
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
            className="surface-card rounded-2xl max-w-xs w-full p-6 text-center space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-medium text-[#ededed]">Scan to join room</h3>
              <button
                onClick={() => setShowQrModal(false)}
                className="text-[#85858b] hover:text-[#ededed] p-1 transition-colors duration-150"
                aria-label="Close QR modal"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {qrDataUrl && (
              <div className="bg-white p-3 rounded-xl inline-block mx-auto">
                <img
                  src={qrDataUrl}
                  alt={`QR Code for room ${room.credentials.code}`}
                  className="w-48 h-48"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="text-xs text-[#85858b]">6-character code</div>
              <div className="font-mono text-2xl font-medium tracking-widest text-[#e5a04d] tabular-nums">
                {room.credentials.code}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

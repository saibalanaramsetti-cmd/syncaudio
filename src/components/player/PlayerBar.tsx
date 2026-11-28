import {
  Lock,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useSyncTune } from '../../context/SyncTuneContext';
import { formatDuration } from '../../utils/audioMetadata';

export function PlayerBar() {
  const { audio, room, onlineSync } = useSyncTune();
  const track = audio.currentTrack;

  const isOnlineHost = Boolean(room.credentials?.isHost);
  const isOnlineSyncedListener = Boolean(
    track?.source === 'supabase' && room.credentials && !room.credentials.isHost
  );
  const canListenerUnlockPlay = Boolean(
    isOnlineSyncedListener && room.playbackState?.isPlaying && !audio.isPlaying
  );

  const handleSkip = async (dir: 1 | -1) => {
    if (!isOnlineHost || room.queue.length === 0) return;
    const idx = room.queue.findIndex(
      (q) => q.trackId === (room.playbackState?.currentTrackId ?? track?.id)
    );
    const nextIdx =
      idx === -1 ? 0 : (idx + dir + room.queue.length) % room.queue.length;
    const target = room.queue[nextIdx];
    if (target) {
      onlineSync.resetLoadedTrack();
      await room.broadcastPlayback({
        currentTrackId: target.trackId,
        isPlaying: true,
        playbackPosition: 0,
      });
    }
  };

  const handlePlayPause = async () => {
    if (!track) return;
    if (track.source === 'supabase' && room.credentials) {
      if (!room.credentials.isHost) {
        if (room.playbackState?.isPlaying && !audio.isPlaying) {
          await audio.play();
        }
        return;
      }
      await room.broadcastPlayback({
        currentTrackId: track.id,
        isPlaying: !audio.isPlaying,
        playbackPosition: audio.getActualTime(),
      });
      return;
    }
    if (audio.isPlaying) {
      audio.pause();
    } else {
      await audio.play();
    }
  };

  const handleSeek = async (val: number) => {
    if (!track) return;
    if (track.source === 'supabase' && room.credentials) {
      if (!room.credentials.isHost) return;
      audio.seek(val);
      await room.broadcastPlayback({
        currentTrackId: track.id,
        isPlaying: audio.isPlaying,
        playbackPosition: val,
      });
      return;
    }
    audio.seek(val);
  };

  return (
    <div className="fixed bottom-12 md:bottom-0 inset-x-0 md:left-64 z-30 glass-panel border-t border-white/10 px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center gap-3 sm:gap-5">
        {/* Track Info */}
        <div className="flex items-center gap-3 w-full sm:w-64 min-w-0">
          <div className="w-11 h-11 rounded-xl overflow-hidden bg-zinc-900 border border-white/10 shrink-0 flex items-center justify-center">
            {track?.artworkUrl ? (
              <img
                src={track.artworkUrl}
                alt={track.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <Music2 className="w-5 h-5 text-violet-400" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-zinc-100 truncate flex items-center gap-1.5">
              <span>{track ? track.title : 'No track playing'}</span>
              {audio.isPlaying && (
                <span className="inline-flex items-end gap-0.5 h-3">
                  <span className="w-0.5 h-full bg-violet-400 animate-eq-1 rounded-full" />
                  <span className="w-0.5 h-full bg-violet-400 animate-eq-2 rounded-full" />
                  <span className="w-0.5 h-full bg-violet-400 animate-eq-3 rounded-full" />
                </span>
              )}
            </div>
            <div className="text-xs text-zinc-400 truncate">
              {track ? track.artist : 'Create or join an Online Room to listen'}
            </div>
          </div>
        </div>

        {/* Center Controls + Seek */}
        <div className="flex-1 w-full flex flex-col items-center gap-1.5">
          <div className="flex items-center gap-3">
            <button
              onClick={() => void handleSkip(-1)}
              disabled={!isOnlineHost || room.queue.length === 0}
              className="p-1.5 rounded-lg text-zinc-300 hover:text-white disabled:opacity-35 transition"
              title="Previous track"
            >
              <SkipBack className="w-4 h-4" />
            </button>

            <button
              onClick={() => void handlePlayPause()}
              disabled={!track || (isOnlineSyncedListener && !canListenerUnlockPlay)}
              className="w-9 h-9 rounded-full bg-violet-600 hover:bg-violet-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white flex items-center justify-center shadow-lg shadow-violet-600/30 transition"
              title={
                canListenerUnlockPlay
                  ? 'Tap to enable audio on this device'
                  : isOnlineSyncedListener
                    ? 'Controlled by room host'
                    : 'Play / Pause'
              }
            >
              {isOnlineSyncedListener && !canListenerUnlockPlay ? (
                <Lock className="w-4 h-4" />
              ) : audio.isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 ml-0.5" />
              )}
            </button>

            <button
              onClick={() => void handleSkip(1)}
              disabled={!isOnlineHost || room.queue.length === 0}
              className="p-1.5 rounded-lg text-zinc-300 hover:text-white disabled:opacity-35 transition"
              title="Next track"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>

          <div className="w-full max-w-xl flex items-center gap-2 text-[11px] text-zinc-400">
            <span className="w-9 text-right tabular-nums">
              {formatDuration(audio.currentTime)}
            </span>
            <input
              type="range"
              min={0}
              max={audio.duration || track?.duration || 100}
              step={0.1}
              value={audio.currentTime}
              disabled={!track || isOnlineSyncedListener}
              onChange={(e) => void handleSeek(Number(e.target.value))}
              className="flex-1 accent-violet-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer disabled:cursor-not-allowed"
            />
            <span className="w-9 tabular-nums">
              {formatDuration(audio.duration || track?.duration || 0)}
            </span>
          </div>
        </div>

        {/* Volume */}
        <div className="hidden lg:flex items-center gap-2 w-36">
          <button
            onClick={() => audio.setVolume(audio.volume > 0 ? 0 : 0.85)}
            className="text-zinc-400 hover:text-zinc-200"
            title="Mute / Unmute"
          >
            {audio.volume === 0 ? (
              <VolumeX className="w-4 h-4" />
            ) : (
              <Volume2 className="w-4 h-4" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={audio.volume}
            onChange={(e) => audio.setVolume(Number(e.target.value))}
            className="w-full accent-violet-500 h-1.5 bg-zinc-800 rounded-lg cursor-pointer"
          />
        </div>
      </div>
    </div>
  );
}

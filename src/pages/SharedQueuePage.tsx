import { Link } from 'react-router-dom';
import { ListMusic, Radio } from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { QueuePanel } from '../components/queue/QueuePanel';

export function SharedQueuePage() {
  const { room, pushToast } = useSyncTune();

  if (!room.credentials) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto mt-8">
        <ListMusic className="w-10 h-10 text-violet-400 mx-auto" />
        <h2 className="text-xl font-bold">No Active Shared Queue</h2>
        <p className="text-xs sm:text-sm text-zinc-400">
          Create or join an Online Room to collaborate on a shared music queue.
        </p>
        <Link
          to="/online-room"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
        >
          <Radio className="w-4 h-4" />
          <span>Go to Online Room</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Shared Queue — {room.credentials.roomName}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Room Code: <span className="font-mono text-violet-300">{room.credentials.code}</span>
        </p>
      </div>

      <QueuePanel
        queue={room.queue}
        currentTrackId={room.playbackState?.currentTrackId ?? null}
        isHost={room.credentials.isHost}
        onUploadFile={(file) => {
          void room
            .uploadTrack(file)
            .then(({ track }) =>
              pushToast({ type: 'success', title: `Added "${track.title}"` })
            )
            .catch((err) =>
              pushToast({
                type: 'error',
                title: 'Upload Failed',
                message: err instanceof Error ? err.message : 'Error',
              })
            );
        }}
        onAddYoutubeUrl={(url) =>
          room
            .addYoutubeTrack(url)
            .then(({ track }) =>
              pushToast({ type: 'success', title: `Added "${track.title}"` })
            )
            .catch((err) =>
              pushToast({
                type: 'error',
                title: 'Invalid YouTube Link',
                message: err instanceof Error ? err.message : 'Error',
              })
            )
        }
        onPlayItem={(item) =>
          void room.broadcastPlayback({
            currentTrackId: item.trackId,
            isPlaying: true,
            playbackPosition: 0,
          })
        }
        onRemoveItem={(id) => void room.deleteQueueTrack(id)}
      />
    </div>
  );
}

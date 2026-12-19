import { Link } from 'react-router-dom';
import { ListMusic, Radio } from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { QueuePanel } from '../components/queue/QueuePanel';

export function SharedQueuePage() {
  const { room, pushToast } = useSyncTune();

  if (!room.credentials) {
    return (
      <div className="surface-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto mt-8">
        <ListMusic className="w-8 h-8 text-[#85858b] mx-auto" strokeWidth={1.5} />
        <h2 className="text-lg font-medium text-[#ededed]">No active shared queue</h2>
        <p className="text-sm text-[#a1a1a6]">
          Create or join an online room to collaborate on a shared music queue.
        </p>
        <Link
          to="/online-room"
          className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] transition-colors duration-150"
        >
          <Radio className="w-4 h-4" strokeWidth={1.5} />
          <span>Go to online room</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#ededed]">
          Shared queue — {room.credentials.roomName}
        </h1>
        <p className="text-xs text-[#a1a1a6] mt-1 font-mono tabular-nums">
          Room {room.credentials.code}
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
                title: 'Upload failed',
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
                title: 'Invalid YouTube link',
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

import { useState } from 'react';
import { Link2, ListMusic, Music, Play, Trash2, Upload, Youtube } from 'lucide-react';
import type { QueueItem } from '../../types';
import { formatDuration } from '../../utils/audioMetadata';

interface QueuePanelProps {
  queue: QueueItem[];
  currentTrackId: string | null;
  isHost: boolean;
  isUploading?: boolean;
  onUploadFile?: (file: File) => void;
  onAddYoutubeUrl?: (url: string) => Promise<void> | void;
  onPlayItem?: (item: QueueItem) => void;
  onRemoveItem?: (itemId: string) => void;
}

export function QueuePanel({
  queue,
  currentTrackId,
  isHost,
  isUploading = false,
  onUploadFile,
  onAddYoutubeUrl,
  onPlayItem,
  onRemoveItem,
}: QueuePanelProps) {
  const [ytUrl, setYtUrl] = useState('');
  const [addingYt, setAddingYt] = useState(false);

  const handleYtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddYoutubeUrl || !ytUrl.trim() || addingYt) return;
    setAddingYt(true);
    try {
      await onAddYoutubeUrl(ytUrl.trim());
      setYtUrl('');
    } finally {
      setAddingYt(false);
    }
  };

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ListMusic className="w-4 h-4 text-violet-400" />
          <h3 className="font-semibold text-sm sm:text-base">Shared Queue</h3>
          <span className="text-xs text-zinc-400">({queue.length})</span>
        </div>

        {onUploadFile && (
          <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white cursor-pointer transition">
            <Upload className="w-3.5 h-3.5" />
            <span>{isUploading ? 'Uploading audio...' : 'Add Audio Track'}</span>
            <input
              type="file"
              accept="audio/*"
              disabled={isUploading}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onUploadFile(file);
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>

      {/* Paste YouTube Video Link Section (directly below upload files section) */}
      {onAddYoutubeUrl && (
        <form onSubmit={(e) => void handleYtSubmit(e)} className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Youtube className="w-4 h-4 text-red-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="url"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              placeholder="Paste YouTube video link (youtube.com or youtu.be)..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-xs text-zinc-100"
            />
          </div>
          <button
            type="submit"
            disabled={!ytUrl.trim() || addingYt}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-600/85 hover:bg-red-500 disabled:opacity-40 text-xs font-semibold text-white transition shrink-0"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>{addingYt ? 'Adding...' : 'Add YouTube'}</span>
          </button>
        </form>
      )}

      {queue.length === 0 ? (
        <div className="py-10 text-center space-y-2 border border-dashed border-white/10 rounded-xl">
          <Music className="w-8 h-8 text-zinc-500 mx-auto" />
          <p className="text-sm font-medium text-zinc-300">Queue is empty</p>
          <p className="text-xs text-zinc-500">
            Upload an audio file (MP3, M4A, WAV, OGG, FLAC — up to 25 MB) to start listening together.
          </p>
        </div>
      ) : (
        <ul className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {queue.map((item, idx) => {
            const isCurrent = item.trackId === currentTrackId;
            return (
              <li
                key={item.id}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border transition ${
                  isCurrent
                    ? 'bg-violet-600/15 border-violet-500/40'
                    : 'bg-white/4 border-white/6 hover:bg-white/7'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs text-zinc-500 w-5 text-center tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-900 shrink-0 flex items-center justify-center">
                    {item.track.artworkUrl ? (
                      <img
                        src={item.track.artworkUrl}
                        alt={item.track.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Music className="w-4 h-4 text-violet-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-zinc-100 truncate">
                      {item.track.title}
                    </div>
                    <div className="text-xs text-zinc-400 truncate">
                      {item.track.artist} • Added by {item.addedByName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-zinc-400 tabular-nums hidden sm:inline">
                    {formatDuration(item.track.duration)}
                  </span>
                  {isHost && onPlayItem && (
                    <button
                      onClick={() => onPlayItem(item)}
                      className="p-2 rounded-lg bg-violet-600/20 hover:bg-violet-600 text-violet-300 hover:text-white transition"
                      title="Play this track for everyone"
                    >
                      <Play className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {isHost && onRemoveItem && (
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="p-2 rounded-lg bg-white/5 hover:bg-red-500/20 text-zinc-400 hover:text-red-300 transition"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

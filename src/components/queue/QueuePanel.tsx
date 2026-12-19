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
    <div className="surface-card rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ListMusic className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
          <h3 className="font-medium text-sm text-[#ededed]">Shared queue</h3>
          <span className="text-xs font-mono text-[#85858b] tabular-nums">
            {queue.length}
          </span>
        </div>

        {onUploadFile && (
          <label className="h-9 px-3.5 inline-flex items-center gap-2 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] cursor-pointer transition-colors duration-150">
            <Upload className="w-4 h-4" strokeWidth={1.5} />
            <span>{isUploading ? 'Uploading audio' : 'Add audio track'}</span>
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
            <Youtube
              className="w-4 h-4 text-[#85858b] absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="url"
              value={ytUrl}
              onChange={(e) => setYtUrl(e.target.value)}
              placeholder="YouTube video or playlist link"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-xs text-[#ededed] placeholder:text-[#85858b]"
            />
          </div>
          <button
            type="submit"
            disabled={!ytUrl.trim() || addingYt}
            className="h-9 px-3.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 disabled:opacity-40 text-xs font-medium text-[#ededed] transition-colors duration-150 shrink-0"
          >
            <Link2 className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>{addingYt ? 'Adding' : 'Add YouTube'}</span>
          </button>
        </form>
      )}

      {queue.length === 0 ? (
        <div className="py-10 text-center space-y-2 border border-dashed border-[#ededed]/10 rounded-xl">
          <Music className="w-6 h-6 text-[#85858b] mx-auto" strokeWidth={1.5} />
          <p className="text-sm font-medium text-[#ededed]">Queue is empty</p>
          <p className="text-xs text-[#85858b]">
            Upload an audio file up to 25 MB or paste a YouTube link above.
          </p>
        </div>
      ) : (
        <ul className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
          {queue.map((item, idx) => {
            const isCurrent = item.trackId === currentTrackId;
            return (
              <li
                key={item.id}
                className={`flex items-center justify-between gap-3 p-2.5 rounded-lg border transition-colors duration-150 ${
                  isCurrent
                    ? 'bg-[#232325] border-[#e5a04d]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'bg-[#141415]/60 border-[#ededed]/6 hover:bg-[#232325]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="text-xs font-mono text-[#85858b] w-5 text-center tabular-nums">
                    {idx + 1}
                  </span>
                  <div className="w-10 h-10 rounded-md overflow-hidden bg-[#232325] shrink-0 flex items-center justify-center">
                    {item.track.artworkUrl ? (
                      <img
                        src={item.track.artworkUrl}
                        alt={item.track.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Music className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-[#ededed] truncate">
                      {item.track.title}
                    </div>
                    <div className="text-xs text-[#85858b] truncate">
                      {item.track.artist} · {item.addedByName}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-mono text-[#85858b] tabular-nums hidden sm:inline">
                    {formatDuration(item.track.duration)}
                  </span>
                  {isHost && onPlayItem && (
                    <button
                      onClick={() => onPlayItem(item)}
                      className="h-8 w-8 rounded-lg bg-[#232325] hover:bg-[#ededed] text-[#ededed] hover:text-[#141415] border border-[#ededed]/8 flex items-center justify-center transition-colors duration-150"
                      title="Play this track for everyone"
                    >
                      <Play className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  )}
                  {isHost && onRemoveItem && (
                    <button
                      onClick={() => onRemoveItem(item.id)}
                      className="h-8 w-8 rounded-lg bg-[#232325] hover:bg-[#e5484d]/15 text-[#85858b] hover:text-[#e5484d] border border-[#ededed]/8 flex items-center justify-center transition-colors duration-150"
                      title="Remove from queue"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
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

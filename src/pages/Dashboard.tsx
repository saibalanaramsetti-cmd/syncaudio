import { Link } from 'react-router-dom';
import {
  ListMusic,
  MessageSquare,
  Radio,
  User,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { formatDuration } from '../utils/audioMetadata';

export function Dashboard() {
  const { identity, connectionStatus, room } = useSyncTune();

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            SyncTune — Listen together. Stay in sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl glass-card text-xs">
            <User className="w-3.5 h-3.5 text-violet-400" />
            <span className="text-zinc-400">Name:</span>
            <span className="font-semibold text-zinc-100">
              {identity.displayName || 'Anonymous Listener'}
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium ${
              connectionStatus === 'online'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
            }`}
          >
            {connectionStatus === 'online' ? (
              <Wifi className="w-3.5 h-3.5" />
            ) : (
              <WifiOff className="w-3.5 h-3.5" />
            )}
            <span>{connectionStatus === 'online' ? 'Online Ready' : 'Disconnected'}</span>
          </div>
        </div>
      </div>

      {/* Current Listening Room */}
      <section className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-violet-400">
            Current Listening Room
          </div>
          {room.credentials ? (
            <>
              <div className="text-xl font-bold text-white">
                {room.credentials.roomName}{' '}
                <span className="text-sm font-mono text-violet-300 ml-1">
                  #{room.credentials.code}
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                {room.members.length} listener(s) •{' '}
                {room.credentials.isHost ? 'You are the Host' : 'Listening as Guest'}
              </p>
            </>
          ) : (
            <>
              <div className="text-base font-semibold text-zinc-200">
                No active online room
              </div>
              <p className="text-xs text-zinc-400">
                Create a room or join a friend&apos;s room with a 6-character code.
              </p>
            </>
          )}
        </div>
        <Link
          to="/online-room"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white self-start sm:self-auto transition"
        >
          <Radio className="w-4 h-4" />
          <span>{room.credentials ? 'Open Room' : 'Create / Join Room'}</span>
        </Link>
      </section>

      {/* Active Room Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Room Queue Preview */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <ListMusic className="w-4 h-4 text-violet-400" />
              <span>Shared Queue</span>
            </div>
            <Link to="/queue" className="text-xs text-violet-400 hover:text-violet-300">
              Open
            </Link>
          </div>
          {room.queue.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              No tracks in the room queue yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {room.queue.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white/4"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-zinc-100 truncate">
                      {item.track.title}
                    </div>
                    <div className="text-[11px] text-zinc-400 truncate">
                      {item.track.artist}
                    </div>
                  </div>
                  <span className="text-[11px] text-zinc-400 tabular-nums">
                    {formatDuration(item.track.duration)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Listeners Preview */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>Listeners ({room.members.length})</span>
            </div>
            <Link
              to="/online-room"
              className="text-xs text-violet-400 hover:text-violet-300"
            >
              Room
            </Link>
          </div>
          {room.members.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              Join a room to see connected listeners.
            </p>
          ) : (
            <ul className="space-y-2">
              {room.members.slice(0, 5).map((m) => (
                <li
                  key={m.participantId}
                  className="flex items-center justify-between p-2 rounded-xl bg-white/4 text-xs"
                >
                  <span className="font-medium text-zinc-100 truncate">{m.displayName}</span>
                  <span className="text-[11px] text-zinc-400 capitalize">{m.role}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Chat Preview */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold text-sm">
              <MessageSquare className="w-4 h-4 text-sky-400" />
              <span>Room Chat</span>
            </div>
            <Link to="/chat" className="text-xs text-violet-400 hover:text-violet-300">
              Open
            </Link>
          </div>
          {room.messages.length === 0 ? (
            <p className="text-xs text-zinc-400 py-6 text-center">
              No room messages yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {room.messages.slice(-4).map((m) => (
                <li key={m.id} className="p-2 rounded-xl bg-white/4 text-xs">
                  <span className="font-semibold text-violet-300">{m.displayName}: </span>
                  <span className="text-zinc-200">{m.content}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

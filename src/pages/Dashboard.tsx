import { Link } from 'react-router-dom';
import { ListMusic, MessageSquare, Radio, User, Users } from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { formatDuration } from '../utils/audioMetadata';

export function Dashboard() {
  const { identity, connectionStatus, room } = useSyncTune();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededed]">
            Dashboard
          </h1>
          <p className="text-sm text-[#a1a1a6] mt-1">
            Active room, shared queue, and session status
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="h-9 px-3 inline-flex items-center gap-2 rounded-lg surface-card text-xs">
            <User className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span className="text-[#85858b]">Name:</span>
            <span className="font-medium text-[#ededed]">
              {identity.displayName || 'Anonymous listener'}
            </span>
          </div>

          <div className="h-9 px-3 inline-flex items-center gap-2 rounded-lg surface-card text-xs text-[#a1a1a6]">
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                connectionStatus === 'online' ? 'bg-[#4cc38a]' : 'bg-[#e5a04d]'
              }`}
            />
            <span>{connectionStatus === 'online' ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      </div>

      {/* Current Listening Room */}
      <section className="surface-card rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-medium text-[#85858b]">
            Current listening room
          </div>
          {room.credentials ? (
            <>
              <div className="text-xl font-medium text-[#ededed] flex items-center gap-2.5">
                <span>{room.credentials.roomName}</span>
                <span className="text-sm font-mono text-[#e5a04d] tabular-nums">
                  {room.credentials.code}
                </span>
              </div>
              <p className="text-xs text-[#a1a1a6] tabular-nums">
                {room.members.length} listener(s) ·{' '}
                {room.credentials.isHost ? 'Host' : 'Listener'}
              </p>
            </>
          ) : (
            <>
              <div className="text-base font-medium text-[#ededed]">
                No active room
              </div>
              <p className="text-xs text-[#a1a1a6]">
                Create a room or join with a 6-character code
              </p>
            </>
          )}
        </div>
        <Link
          to="/online-room"
          className="h-10 px-4 inline-flex items-center gap-2 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] self-start sm:self-auto transition-colors duration-150"
        >
          <Radio className="w-4 h-4" strokeWidth={1.5} />
          <span>{room.credentials ? 'Open room' : 'Create or join room'}</span>
        </Link>
      </section>

      {/* Active Room Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Room Queue Preview (wider) */}
        <div className="lg:col-span-5 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
              <ListMusic className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Shared queue</span>
            </div>
            <Link to="/queue" className="text-xs text-[#a1a1a6] hover:text-[#ededed]">
              Open
            </Link>
          </div>
          {room.queue.length === 0 ? (
            <p className="text-xs text-[#85858b] py-6 text-center">
              No tracks in the room queue
            </p>
          ) : (
            <ul className="space-y-2">
              {room.queue.slice(0, 5).map((item) => (
                <li
                  key={item.id}
                  className="h-11 px-3 flex items-center justify-between gap-2 rounded-lg bg-[#232325] border border-[#ededed]/6"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#ededed] truncate">
                      {item.track.title}
                    </div>
                    <div className="text-[11px] text-[#85858b] truncate">
                      {item.track.artist}
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-[#85858b] tabular-nums">
                    {formatDuration(item.track.duration)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Listeners Preview */}
        <div className="lg:col-span-3 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
              <Users className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span className="tabular-nums">Listeners ({room.members.length})</span>
            </div>
            <Link
              to="/online-room"
              className="text-xs text-[#a1a1a6] hover:text-[#ededed]"
            >
              Room
            </Link>
          </div>
          {room.members.length === 0 ? (
            <p className="text-xs text-[#85858b] py-6 text-center">
              Join a room to see listeners
            </p>
          ) : (
            <ul className="space-y-2">
              {room.members.slice(0, 5).map((m) => (
                <li
                  key={m.participantId}
                  className="h-9 px-3 flex items-center justify-between rounded-lg bg-[#232325] text-xs"
                >
                  <span className="font-medium text-[#ededed] truncate">
                    {m.displayName}
                  </span>
                  <span className="text-[11px] text-[#85858b] capitalize">{m.role}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent Chat Preview */}
        <div className="lg:col-span-4 surface-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
              <MessageSquare className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
              <span>Room chat</span>
            </div>
            <Link to="/chat" className="text-xs text-[#a1a1a6] hover:text-[#ededed]">
              Open
            </Link>
          </div>
          {room.messages.length === 0 ? (
            <p className="text-xs text-[#85858b] py-6 text-center">No messages yet</p>
          ) : (
            <ul className="space-y-2">
              {room.messages.slice(-4).map((m) => (
                <li key={m.id} className="p-2.5 rounded-lg bg-[#232325] text-xs">
                  <span className="font-medium text-[#ededed]">{m.displayName}: </span>
                  <span className="text-[#a1a1a6]">{m.content}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

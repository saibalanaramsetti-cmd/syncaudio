import { Link } from 'react-router-dom';
import { MessageSquare, Radio } from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { ChatPanel } from '../components/chat/ChatPanel';

export function ChatPage() {
  const { room, identity } = useSyncTune();

  if (!room.credentials) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto mt-8">
        <MessageSquare className="w-10 h-10 text-violet-400 mx-auto" />
        <h2 className="text-xl font-bold">No Active Room Chat</h2>
        <p className="text-xs sm:text-sm text-zinc-400">
          Join or create an Online Room to chat in real time with other listeners.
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Room Chat — {room.credentials.roomName}
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Chatting as <span className="text-violet-300 font-medium">{identity.displayName || 'Guest'}</span>
        </p>
      </div>

      <ChatPanel
        messages={room.messages}
        currentParticipantId={identity.participantId}
        onSendMessage={room.sendMessage}
      />
    </div>
  );
}

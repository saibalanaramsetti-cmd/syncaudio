import { Link } from 'react-router-dom';
import { MessageSquare, Radio } from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';
import { ChatPanel } from '../components/chat/ChatPanel';

export function ChatPage() {
  const { room, identity } = useSyncTune();

  if (!room.credentials) {
    return (
      <div className="surface-card rounded-2xl p-8 text-center space-y-3 max-w-lg mx-auto mt-8">
        <MessageSquare className="w-8 h-8 text-[#85858b] mx-auto" strokeWidth={1.5} />
        <h2 className="text-lg font-medium text-[#ededed]">No active room chat</h2>
        <p className="text-sm text-[#a1a1a6]">
          Join or create an online room to chat in real time with other listeners.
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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-medium tracking-[-0.02em] text-[#ededed]">
          Room chat — {room.credentials.roomName}
        </h1>
        <p className="text-xs text-[#a1a1a6] mt-1">
          Chatting as <span className="text-[#ededed] font-medium">{identity.displayName || 'Guest'}</span>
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

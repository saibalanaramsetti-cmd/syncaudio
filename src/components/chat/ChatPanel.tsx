import React, { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import type { ChatMessage } from '../../types';

interface ChatPanelProps {
  messages: ChatMessage[];
  currentParticipantId: string;
  onSendMessage: (content: string) => Promise<void> | void;
}

export function ChatPanel({
  messages,
  currentParticipantId,
  onSendMessage,
}: ChatPanelProps) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      await onSendMessage(trimmed);
      setText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="surface-card rounded-2xl p-4 flex flex-col h-[380px]">
      <div className="flex items-center gap-2 pb-3 border-b border-[#ededed]/8">
        <MessageSquare className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
        <h3 className="font-medium text-sm text-[#ededed]">Room chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-[#85858b] text-center py-10">
            No messages yet
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.participantId === currentParticipantId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[11px] text-[#85858b] mb-0.5 px-1">
                  {isMine ? 'You' : m.displayName}
                </span>
                <div
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                    isMine
                      ? 'bg-[#ededed] text-[#141415] font-medium'
                      : 'bg-[#232325] text-[#ededed] border border-[#ededed]/6'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="pt-2 flex gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Message the room"
          maxLength={1000}
          className="flex-1 h-9 px-3 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-xs text-[#ededed] placeholder:text-[#85858b]"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="h-9 px-3 rounded-lg bg-[#ededed] hover:bg-white disabled:opacity-40 text-[#141415] transition-colors duration-150 flex items-center justify-center"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5" strokeWidth={1.5} />
        </button>
      </form>
    </div>
  );
}

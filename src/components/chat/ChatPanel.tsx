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
    <div className="glass-card rounded-2xl p-4 flex flex-col h-[380px]">
      <div className="flex items-center gap-2 pb-3 border-b border-white/8">
        <MessageSquare className="w-4 h-4 text-violet-400" />
        <h3 className="font-semibold text-sm">Room Chat</h3>
      </div>

      <div className="flex-1 overflow-y-auto py-3 space-y-2.5 pr-1">
        {messages.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-10">
            No messages yet. Say hello to the room!
          </p>
        ) : (
          messages.map((m) => {
            const isMine = m.participantId === currentParticipantId;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span className="text-[10px] text-zinc-400 mb-0.5 px-1">
                  {isMine ? 'You' : m.displayName}
                </span>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                    isMine
                      ? 'bg-violet-600 text-white rounded-br-sm'
                      : 'bg-white/8 text-zinc-200 rounded-bl-sm'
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
          placeholder="Message the room..."
          maxLength={1000}
          className="flex-1 px-3.5 py-2 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-xs text-zinc-100"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="px-3.5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white transition flex items-center justify-center"
          aria-label="Send message"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
}

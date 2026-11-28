import { Crown, Users } from 'lucide-react';
import type { RoomMember } from '../../types';

interface MembersPanelProps {
  members: RoomMember[];
  currentParticipantId: string;
}

export function MembersPanel({ members, currentParticipantId }: MembersPanelProps) {
  return (
    <div className="glass-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <Users className="w-4 h-4 text-violet-400" />
          <span>Listeners</span>
        </div>
        <span className="px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300 text-xs font-medium">
          {members.length}
        </span>
      </div>

      {members.length === 0 ? (
        <p className="text-xs text-zinc-400 py-4 text-center">No listeners connected yet.</p>
      ) : (
        <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {members.map((m) => (
            <li
              key={m.participantId}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/4 border border-white/6"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-violet-500/40 to-purple-800/40 border border-violet-400/30 flex items-center justify-center text-xs font-bold text-violet-200 shrink-0">
                  {m.displayName.slice(0, 1).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-zinc-200 truncate">
                  {m.displayName}
                  {m.participantId === currentParticipantId && (
                    <span className="text-zinc-400 ml-1">(You)</span>
                  )}
                </span>
              </div>
              {m.role === 'host' && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-[10px] font-semibold text-amber-300">
                  <Crown className="w-3 h-3" />
                  Host
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

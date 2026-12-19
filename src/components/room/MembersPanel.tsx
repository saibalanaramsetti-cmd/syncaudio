import { Crown, Users } from 'lucide-react';
import type { RoomMember } from '../../types';

interface MembersPanelProps {
  members: RoomMember[];
  currentParticipantId: string;
}

export function MembersPanel({ members, currentParticipantId }: MembersPanelProps) {
  return (
    <div className="surface-card rounded-2xl p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
          <Users className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
          <span>Listeners</span>
        </div>
        <span className="text-xs font-mono text-[#85858b] tabular-nums">
          {members.length}
        </span>
      </div>

      {members.length === 0 ? (
        <p className="text-xs text-[#85858b] py-4 text-center">No listeners connected</p>
      ) : (
        <ul className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
          {members.map((m) => (
            <li
              key={m.participantId}
              className="h-10 flex items-center justify-between gap-2 px-3 rounded-lg bg-[#232325] border border-[#ededed]/6"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-6 h-6 rounded-md bg-[#19191b] border border-[#ededed]/10 flex items-center justify-center text-[11px] font-mono font-medium text-[#ededed] shrink-0">
                  {m.displayName.slice(0, 1).toUpperCase()}
                </div>
                <span className="text-xs font-medium text-[#ededed] truncate">
                  {m.displayName}
                  {m.participantId === currentParticipantId && (
                    <span className="text-[#85858b] ml-1">(You)</span>
                  )}
                </span>
              </div>
              {m.role === 'host' && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#e5a04d]">
                  <Crown className="w-3 h-3" strokeWidth={1.5} />
                  <span>Host</span>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

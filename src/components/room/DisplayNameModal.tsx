import React, { useState } from 'react';
import { UserCheck, X } from 'lucide-react';

interface DisplayNameModalProps {
  isOpen: boolean;
  initialName?: string;
  actionLabel?: string;
  onConfirm: (name: string) => void;
  onClose: () => void;
}

const SUGGESTIONS = ['Bala', 'Rahul', 'Friend 1'];

export function DisplayNameModal({
  isOpen,
  initialName = '',
  actionLabel = 'Continue to room',
  onConfirm,
  onClose,
}: DisplayNameModalProps) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Enter a temporary display name');
      return;
    }
    onConfirm(trimmed.slice(0, 40));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="surface-card rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <div>
              <h2 className="text-base font-medium text-[#ededed]">
                Choose a display name
              </h2>
              <p className="text-xs text-[#85858b]">No signup or login required</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#85858b] hover:text-[#ededed] p-1 transition-colors duration-150"
            aria-label="Close"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#a1a1a6] mb-1.5">
              Temporary display name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Bala, Rahul, Friend 1"
              maxLength={40}
              autoFocus
              className="w-full h-10 px-3.5 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-sm text-[#ededed]"
            />
            {error && <p className="text-xs text-[#e5484d] mt-1.5">{error}</p>}
          </div>

          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setName(s);
                  setError('');
                }}
                className="h-7 px-2.5 rounded-md bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
              >
                {s}
              </button>
            ))}
          </div>

          <p className="text-xs text-[#85858b] leading-relaxed">
            SyncTune stores your display name and anonymous ID in your browser. Clearing
            browser data removes them.
          </p>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-3.5 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] transition-colors duration-150"
            >
              {actionLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

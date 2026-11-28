import React, { useState } from 'react';
import { Sparkles, UserCheck, X } from 'lucide-react';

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
  actionLabel = 'Continue to Room',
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
      setError('Please enter a temporary display name.');
      return;
    }
    onConfirm(trimmed.slice(0, 40));
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="glass-card rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-300">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Choose a Display Name</h2>
              <p className="text-xs text-zinc-400">No signup or login required</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-zinc-400 hover:text-zinc-200 p-1"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1.5">
              Temporary Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="e.g. Bala, Rahul, Friend 1"
              maxLength={40}
              autoFocus
              className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-sm text-zinc-100"
            />
            {error && <p className="text-xs text-red-400 mt-1.5">{error}</p>}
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
                className="px-2.5 py-1 rounded-full bg-white/6 hover:bg-violet-500/20 border border-white/10 text-xs text-zinc-300 transition"
              >
                {s}
              </button>
            ))}
          </div>

          <div className="rounded-xl bg-violet-500/10 border border-violet-500/20 p-3 text-xs text-zinc-300 flex gap-2">
            <Sparkles className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
            <span>
              SyncTune stores your display name and anonymous ID only in your browser.
              Clearing browser data will remove them.
            </span>
          </div>

          <div className="flex justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-medium text-zinc-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white shadow-lg shadow-violet-600/25"
            >
              {actionLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

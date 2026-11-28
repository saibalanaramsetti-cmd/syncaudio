import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Settings as SettingsIcon,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';

export function Settings() {
  const {
    identity,
    setDisplayName,
    resetLocalData,
    pwaInstallPrompt,
    triggerPwaInstall,
  } = useSyncTune();

  const [nameInput, setNameInput] = useState(identity.displayName);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setDisplayName(nameInput);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2.5">
          <SettingsIcon className="w-6 h-6 text-violet-400" />
          <span>Settings &amp; Privacy</span>
        </h1>
        <p className="text-xs sm:text-sm text-zinc-400 mt-1">
          Manage your temporary login-free identity and browser session data.
        </p>
      </div>

      {/* Display Name & Temporary ID */}
      <form onSubmit={handleSaveName} className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-semibold text-base">
          <User className="w-4 h-4 text-violet-400" />
          <span>Temporary Display Name</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="e.g. Bala, Rahul, Friend 1"
            maxLength={40}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-zinc-900/90 border border-white/10 focus:border-violet-500 focus:outline-none text-sm"
          />
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition"
          >
            Save Display Name
          </button>
        </div>

        <div className="text-xs text-zinc-400 space-y-1 pt-1">
          <div>
            Anonymous Participant ID:{' '}
            <code className="text-violet-300 bg-white/5 px-2 py-0.5 rounded">
              {identity.participantId}
            </code>
          </div>
          <p className="text-zinc-500">
            Note: No account or login is used. Clearing your browser&apos;s site data will
            remove this temporary ID and display name.
          </p>
        </div>
      </form>

      {/* PWA & Session Data */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 font-semibold text-base">
            <Shield className="w-4 h-4 text-emerald-400" />
            <span>Session &amp; App</span>
          </div>
          {pwaInstallPrompt ? (
            <button
              onClick={() => void triggerPwaInstall()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Install SyncTune App</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-400">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              App Ready
            </span>
          )}
        </div>

        <div className="pt-2 border-t border-white/8 flex items-center justify-between flex-wrap gap-3">
          <p className="text-xs text-zinc-400">
            Clear your locally stored display name, active room session, and temporary participant ID.
          </p>
          <button
            onClick={() => void resetLocalData()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-xs font-semibold text-red-300 transition"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Clear Local Data</span>
          </button>
        </div>
      </div>
    </div>
  );
}

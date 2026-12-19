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
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl sm:text-3xl font-medium tracking-[-0.02em] text-[#ededed] flex items-center gap-2.5">
          <SettingsIcon className="w-5 h-5 text-[#85858b]" strokeWidth={1.5} />
          <span>Settings &amp; privacy</span>
        </h1>
        <p className="text-sm text-[#a1a1a6] mt-1">
          Manage your temporary display name and browser session data
        </p>
      </div>

      {/* Display Name & Temporary ID */}
      <form onSubmit={handleSaveName} className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
          <User className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
          <span>Temporary display name</span>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={nameInput}
            onChange={(e) => setNameInput(e.target.value)}
            placeholder="Bala, Rahul, Friend 1"
            maxLength={40}
            className="flex-1 h-10 px-3.5 rounded-lg bg-[#232325] border border-[#ededed]/8 focus:border-[#ededed]/30 focus:outline-none text-sm text-[#ededed]"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] transition-colors duration-150"
          >
            Save name
          </button>
        </div>

        <div className="text-xs text-[#a1a1a6] space-y-1.5 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span>Anonymous ID:</span>
            <code className="font-mono text-[#ededed] bg-[#232325] px-2 py-0.5 rounded">
              {identity.participantId}
            </code>
          </div>
          <p className="text-[#85858b]">
            No account or login is used. Clearing browser site data removes this temporary ID
            and display name.
          </p>
        </div>
      </form>

      {/* PWA & Session Data */}
      <div className="surface-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2 font-medium text-sm text-[#ededed]">
            <Shield className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>Session &amp; app</span>
          </div>
          {pwaInstallPrompt ? (
            <button
              onClick={() => void triggerPwaInstall()}
              className="h-9 px-3.5 inline-flex items-center gap-2 rounded-lg bg-[#ededed] hover:bg-white text-xs font-medium text-[#141415] transition-colors duration-150"
            >
              <Download className="w-4 h-4" strokeWidth={1.5} />
              <span>Install SyncTune</span>
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-[#a1a1a6]">
              <CheckCircle2 className="w-4 h-4 text-[#4cc38a]" strokeWidth={1.5} />
              <span>App ready</span>
            </span>
          )}
        </div>

        <div className="pt-4 border-t border-[#ededed]/8 flex items-center justify-between flex-wrap gap-3">
          <p className="text-xs text-[#a1a1a6]">
            Clear your locally stored display name, active room session, and participant ID.
          </p>
          <button
            onClick={() => void resetLocalData()}
            className="h-9 px-3.5 inline-flex items-center gap-2 rounded-lg bg-[#232325] hover:bg-[#e5484d]/15 border border-[#ededed]/8 hover:border-[#e5484d]/30 text-xs font-medium text-[#e5484d] transition-colors duration-150"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.5} />
            <span>Clear local data</span>
          </button>
        </div>
      </div>
    </div>
  );
}

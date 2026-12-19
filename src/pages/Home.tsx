import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Instagram,
  ListMusic,
  MessageCircle,
  Phone,
  Radio,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useSyncTune } from '../context/SyncTuneContext';

export function Home() {
  const { pwaInstallPrompt, triggerPwaInstall, room } = useSyncTune();

  return (
    <div className="space-y-12 py-4">
      {/* Asymmetric Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-5">
          <h1 className="text-4xl sm:text-5xl font-medium tracking-[-0.02em] text-[#ededed] leading-[1.06]">
            Listen together, stay in sync
          </h1>

          <p className="text-base sm:text-lg text-[#a1a1a6] leading-relaxed max-w-xl">
            Open a room, share a 6-character code or QR, and play uploaded audio or YouTube
            links across every phone and laptop in the room without creating an account.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to="/online-room"
              className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[#ededed] hover:bg-white text-sm font-medium text-[#141415] transition-colors duration-150"
            >
              <span>
                {room.credentials
                  ? `Open room (${room.credentials.code})`
                  : 'Create or join room'}
              </span>
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </Link>

            <Link
              to="/dashboard"
              className="h-11 px-5 inline-flex items-center gap-2 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-sm font-medium text-[#ededed] transition-colors duration-150"
            >
              <span>Dashboard</span>
            </Link>

            {pwaInstallPrompt && (
              <button
                onClick={() => void triggerPwaInstall()}
                className="h-11 px-4 inline-flex items-center gap-2 rounded-lg bg-transparent hover:bg-[#19191b] border border-[#ededed]/8 text-sm font-medium text-[#a1a1a6] hover:text-[#ededed] transition-colors duration-150"
              >
                <Download className="w-4 h-4" strokeWidth={1.5} />
                <span>Install app</span>
              </button>
            )}
          </div>
        </div>

        {/* Product Moment: Live Room Sync Preview */}
        <div className="lg:col-span-5">
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-[#ededed]/8 pb-3">
              <div className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                <span className="text-sm font-medium text-[#ededed]">Weekend session</span>
              </div>
              <span className="text-xs font-mono text-[#e5a04d] tabular-nums">
                2PVBC2
              </span>
            </div>

            <div className="rounded-xl bg-[#232325] border border-[#ededed]/8 p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#ededed] truncate">
                    Midnight City (Audio)
                  </div>
                  <div className="text-xs text-[#85858b] truncate">
                    Synced across 3 devices
                  </div>
                </div>
                <span className="text-xs font-mono text-[#a1a1a6] tabular-nums shrink-0">
                  01:42 / 03:54
                </span>
              </div>
              <div className="h-1 w-full rounded-full bg-[#141415] overflow-hidden">
                <div className="h-full w-[44%] bg-[#e5a04d] rounded-full" />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs text-[#85858b]">
              <div className="flex items-center gap-3">
                <span className="text-[#ededed]">Bala · Host</span>
                <span>Rahul</span>
                <span>Friend 1</span>
              </div>
              <span className="font-mono text-[#4cc38a] tabular-nums">±18 ms</span>
            </div>
          </div>
        </div>
      </section>

      {/* Asymmetric Feature Grid */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-5">
        <Link
          to="/online-room"
          className="md:col-span-6 surface-card rounded-2xl p-6 hover:bg-[#1e1e21] transition-colors duration-150 space-y-2.5"
        >
          <div className="flex items-center gap-2.5 text-[#ededed]">
            <Radio className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <h2 className="text-base font-medium">6-character code and QR join</h2>
          </div>
          <p className="text-sm text-[#a1a1a6] leading-relaxed">
            Start a private room in one tap and share a 6-character code or scannable QR code
            so friends can join from any phone browser.
          </p>
        </Link>

        <Link
          to="/queue"
          className="md:col-span-3 surface-card rounded-2xl p-6 hover:bg-[#1e1e21] transition-colors duration-150 space-y-2.5"
        >
          <div className="flex items-center gap-2.5 text-[#ededed]">
            <ListMusic className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <h2 className="text-base font-medium">Audio and YouTube</h2>
          </div>
          <p className="text-sm text-[#a1a1a6] leading-relaxed">
            Upload any audio file up to 25 MB or paste YouTube video and playlist links into
            the shared queue.
          </p>
        </Link>

        <Link
          to="/chat"
          className="md:col-span-3 surface-card rounded-2xl p-6 hover:bg-[#1e1e21] transition-colors duration-150 space-y-2.5"
        >
          <div className="flex items-center gap-2.5 text-[#ededed]">
            <Users className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <h2 className="text-base font-medium">Live room chat</h2>
          </div>
          <p className="text-sm text-[#a1a1a6] leading-relaxed">
            See connected listeners and chat in real time while the host controls playback.
          </p>
        </Link>
      </section>

      {/* Privacy Notice */}
      <section className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <ShieldCheck
            className="w-4 h-4 text-[#85858b] shrink-0 mt-0.5"
            strokeWidth={1.5}
          />
          <div>
            <h3 className="text-sm font-medium text-[#ededed]">
              Account-free temporary sessions
            </h3>
            <p className="text-xs text-[#a1a1a6] mt-1 max-w-2xl">
              SyncTune generates a random participant ID in your browser and deletes room
              audio files when the host ends the room.
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="h-9 px-3.5 inline-flex items-center rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] shrink-0 transition-colors duration-150"
        >
          Privacy &amp; settings
        </Link>
      </section>

      {/* Creator Contact Footer */}
      <footer className="surface-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-[#85858b]">
          Built by <span className="font-medium text-[#ededed]">Sai Bala</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="tel:+919182869779"
            title="Call +91 9182869779"
            aria-label="Call +91 9182869779"
            className="h-9 px-3 inline-flex items-center gap-2 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] font-mono tabular-nums transition-colors duration-150"
          >
            <Phone className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>9182869779</span>
          </a>

          <a
            href="https://wa.me/919182869779"
            target="_blank"
            rel="noopener noreferrer"
            title="WhatsApp"
            aria-label="WhatsApp"
            className="h-9 px-3 inline-flex items-center gap-2 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150"
          >
            <MessageCircle className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>WhatsApp</span>
          </a>

          <a
            href="https://www.instagram.com/sai_bala_n/?hl=en"
            target="_blank"
            rel="noopener noreferrer"
            title="Instagram"
            aria-label="Instagram"
            className="h-9 px-3 inline-flex items-center gap-2 rounded-lg bg-[#232325] hover:bg-[#2a2a2d] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150"
          >
            <Instagram className="w-4 h-4 text-[#85858b]" strokeWidth={1.5} />
            <span>Instagram</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

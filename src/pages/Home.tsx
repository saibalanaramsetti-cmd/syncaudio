import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Instagram,
  ListMusic,
  LockOpen,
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
    <div className="space-y-10 py-2">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl glass-card p-6 sm:p-10 lg:p-12 purple-glow">
        <div className="absolute -top-24 -right-24 w-72 h-72 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="relative max-w-3xl space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-500/30 text-xs font-medium text-violet-200">
            <LockOpen className="w-3.5 h-3.5" />
            <span>100% Login-Free • No Signup • Open &amp; Listen</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-tight">
            Listen together.{' '}
            <span className="bg-gradient-to-r from-violet-400 to-purple-300 bg-clip-text text-transparent">
              Stay in sync.
            </span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 leading-relaxed max-w-2xl">
            SyncTune is a collaborative music-listening web app built for instant group
            sessions. Create a room, share a 6-character code, upload MP3s, and play audio
            across all connected phones and laptops in unison.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/online-room"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-sm font-semibold text-white shadow-lg shadow-violet-600/30 transition"
            >
              <Radio className="w-4 h-4" />
              <span>{room.credentials ? `Open Room (${room.credentials.code})` : 'Create or Join Room'}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/8 hover:bg-white/12 border border-white/10 text-sm font-semibold text-zinc-100 transition"
            >
              <span>Dashboard</span>
            </Link>
            {pwaInstallPrompt && (
              <button
                onClick={() => void triggerPwaInstall()}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-sm font-semibold text-emerald-200 transition"
              >
                <Download className="w-4 h-4" />
                <span>Install App</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Core Online Features */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <Link
          to="/online-room"
          className="glass-card rounded-2xl p-6 hover:border-violet-400/40 transition group space-y-3"
        >
          <div className="w-11 h-11 rounded-xl bg-violet-600/20 border border-violet-500/30 flex items-center justify-center text-violet-300">
            <Radio className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white group-hover:text-violet-300 transition">
            6-Character Room Sync
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Create a room in one tap and let friends join from any phone or laptop using a
            simple 6-character code.
          </p>
        </Link>

        <Link
          to="/queue"
          className="glass-card rounded-2xl p-6 hover:border-emerald-400/40 transition group space-y-3"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-600/20 border border-emerald-500/30 flex items-center justify-center text-emerald-300">
            <ListMusic className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white group-hover:text-emerald-300 transition">
            Shared Cloud Queue
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Upload MP3 tracks (up to 25 MB) to private room storage with signed URLs and
            host-controlled playback.
          </p>
        </Link>

        <Link
          to="/chat"
          className="glass-card rounded-2xl p-6 hover:border-sky-400/40 transition group space-y-3"
        >
          <div className="w-11 h-11 rounded-xl bg-sky-600/20 border border-sky-500/30 flex items-center justify-center text-sky-300">
            <Users className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-white group-hover:text-sky-300 transition">
            Live Listeners &amp; Chat
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            See everyone connected to your room, stay synced across tabs, and chat in real
            time without any account.
          </p>
        </Link>
      </section>

      {/* Privacy Notice */}
      <section className="glass-card rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-white">
              Privacy-First, Account-Free Architecture
            </h3>
            <p className="text-xs text-zinc-400 mt-1 max-w-2xl">
              SyncTune generates a random temporary participant ID in your browser and never
              asks for email, passwords, or accounts.
            </p>
          </div>
        </div>
        <Link
          to="/settings"
          className="px-4 py-2 rounded-xl bg-white/6 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 shrink-0"
        >
          Privacy &amp; Settings
        </Link>
      </section>

      {/* Creator Contact Footer */}
      <footer className="glass-card rounded-2xl px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-xs text-zinc-400">
          Built by <span className="font-semibold text-zinc-200">Sai Bala</span> • Connect with me
        </div>
        <div className="flex items-center gap-3">
          <a
            href="tel:+919182869779"
            title="Call +91 9182869779"
            aria-label="Call +91 9182869779"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/6 hover:bg-violet-600/25 border border-white/10 hover:border-violet-400/40 text-xs font-medium text-zinc-200 transition"
          >
            <Phone className="w-4 h-4 text-violet-400" />
            <span>9182869779</span>
          </a>

          <a
            href="https://wa.me/919182869779"
            target="_blank"
            rel="noopener noreferrer"
            title="WhatsApp"
            aria-label="WhatsApp"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/6 hover:bg-emerald-600/25 border border-white/10 hover:border-emerald-400/40 text-xs font-medium text-zinc-200 transition"
          >
            <MessageCircle className="w-4 h-4 text-emerald-400" />
            <span>WhatsApp</span>
          </a>

          <a
            href="https://www.instagram.com/sai_bala_n/?hl=en"
            target="_blank"
            rel="noopener noreferrer"
            title="Instagram"
            aria-label="Instagram"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/6 hover:bg-pink-600/25 border border-white/10 hover:border-pink-400/40 text-xs font-medium text-zinc-200 transition"
          >
            <Instagram className="w-4 h-4 text-pink-400" />
            <span>Instagram</span>
          </a>
        </div>
      </footer>
    </div>
  );
}

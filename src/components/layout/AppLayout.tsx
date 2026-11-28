import { NavLink, Outlet } from 'react-router-dom';
import {
  Disc3,
  Download,
  Home,
  LayoutDashboard,
  ListMusic,
  MessageSquare,
  Radio,
  Settings,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { useSyncTune } from '../../context/SyncTuneContext';
import { PlayerBar } from '../player/PlayerBar';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/online-room', label: 'Online Room', icon: Radio },
  { to: '/queue', label: 'Shared Queue', icon: ListMusic },
  { to: '/chat', label: 'Room Chat', icon: MessageSquare },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function AppLayout() {
  const {
    identity,
    connectionStatus,
    room,
    toasts,
    dismissToast,
    pwaInstallPrompt,
    triggerPwaInstall,
  } = useSyncTune();

  return (
    <div className="min-h-screen bg-[#09090d] text-zinc-100 flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-white/8 bg-[#0c0c12]/95 backdrop-blur-xl z-30">
        <div className="px-5 py-5 border-b border-white/8 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center shadow-lg shadow-violet-600/30">
            <Disc3 className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="font-bold tracking-tight text-lg leading-none">SyncTune</div>
            <div className="text-[11px] text-zinc-400 mt-1">Listen together. Stay in sync.</div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-violet-600/20 text-violet-200 border border-violet-500/30 shadow-sm'
                      : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/5 border border-transparent'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/8 space-y-3">
          {pwaInstallPrompt && (
            <button
              onClick={() => void triggerPwaInstall()}
              className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-xs font-semibold text-white transition"
            >
              <Download className="w-3.5 h-3.5" />
              Install SyncTune App
            </button>
          )}
          <div className="rounded-xl bg-white/4 border border-white/8 p-3 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-zinc-400">Identity</span>
              <span className="text-emerald-400 font-medium">Login-Free</span>
            </div>
            <div className="font-semibold text-zinc-100 truncate">
              {identity.displayName || 'Anonymous Listener'}
            </div>
            {room.credentials && (
              <div className="text-[11px] text-violet-300 truncate">
                Room: {room.credentials.roomName} ({room.credentials.code})
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-36 md:pb-24">
        <header className="sticky top-0 z-20 glass-panel border-b border-white/8 px-4 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center">
              <Disc3 className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base">SyncTune</span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-zinc-400">
            <span>No signup required</span>
            <span>•</span>
            <span>Temporary session ID active</span>
          </div>

          <div className="flex items-center gap-2.5 ml-auto">
            {room.credentials && (
              <NavLink
                to="/online-room"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-xs font-medium text-violet-200 hover:bg-violet-500/25 transition"
              >
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                Room {room.credentials.code}
              </NavLink>
            )}

            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border ${
                connectionStatus === 'online'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              }`}
            >
              {connectionStatus === 'online' ? (
                <Wifi className="w-3.5 h-3.5" />
              ) : (
                <WifiOff className="w-3.5 h-3.5" />
              )}
              <span className="capitalize">{connectionStatus}</span>
            </div>

            <NavLink
              to="/settings"
              className="px-3 py-1.5 rounded-full bg-white/6 hover:bg-white/10 border border-white/10 text-xs font-medium text-zinc-200 transition truncate max-w-[130px]"
            >
              {identity.displayName || 'Set Name'}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <PlayerBar />

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 glass-panel border-t border-white/10 flex items-center justify-around py-1.5 px-1">
        {[
          { to: '/', label: 'Home', icon: Home, end: true },
          { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/online-room', label: 'Room', icon: Radio },
          { to: '/queue', label: 'Queue', icon: ListMusic },
          { to: '/chat', label: 'Chat', icon: MessageSquare },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-lg text-[10px] font-medium ${
                  isActive ? 'text-violet-400' : 'text-zinc-400'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Toast Notifications */}
      <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto glass-panel rounded-xl p-3.5 shadow-xl border flex items-start gap-3 ${
              t.type === 'error'
                ? 'border-red-500/40'
                : t.type === 'warning'
                  ? 'border-amber-500/40'
                  : t.type === 'success'
                    ? 'border-emerald-500/40'
                    : 'border-violet-500/40'
            }`}
          >
            <div className="flex-1 min-w-0">
              <div className="text-sm font-semibold text-zinc-100">{t.title}</div>
              {t.message && <p className="text-xs text-zinc-400 mt-0.5">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-zinc-400 hover:text-zinc-200 p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

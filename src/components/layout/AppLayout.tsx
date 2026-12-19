import { NavLink, Outlet } from 'react-router-dom';
import {
  Download,
  Home,
  LayoutDashboard,
  ListMusic,
  MessageSquare,
  Radio,
  Settings,
  X,
} from 'lucide-react';
import { useSyncTune } from '../../context/SyncTuneContext';
import { PlayerBar } from '../player/PlayerBar';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/online-room', label: 'Online room', icon: Radio },
  { to: '/queue', label: 'Shared queue', icon: ListMusic },
  { to: '/chat', label: 'Room chat', icon: MessageSquare },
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
    <div className="min-h-screen bg-[#141415] text-[#ededed] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[#ededed]/8 bg-[#0f0f10] z-30">
        <div className="h-16 px-4 border-b border-[#ededed]/8 flex items-center gap-2.5">
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect x="2" y="7" width="2.5" height="6" rx="1" fill="#ededed" />
            <rect x="6.5" y="4" width="2.5" height="12" rx="1" fill="#e5a04d" />
            <rect x="11" y="2" width="2.5" height="16" rx="1" fill="#ededed" />
            <rect x="15.5" y="6" width="2.5" height="8" rx="1" fill="#a1a1a6" />
          </svg>
          <span className="font-medium tracking-tight text-base text-[#ededed]">
            SyncTune
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `h-9 px-3 rounded-lg flex items-center gap-2.5 text-[14px] font-medium transition-colors duration-150 ${
                    isActive
                      ? 'bg-[#232325] text-[#ededed] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'text-[#a1a1a6] hover:text-[#ededed] hover:bg-[#19191b]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0 text-[#85858b]" strokeWidth={1.5} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#ededed]/8 space-y-3">
          {pwaInstallPrompt && (
            <button
              onClick={() => void triggerPwaInstall()}
              className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-lg bg-[#ededed] hover:bg-white text-[13px] font-medium text-[#141415] transition-colors duration-150"
            >
              <Download className="w-4 h-4" strokeWidth={1.5} />
              <span>Install app</span>
            </button>
          )}
          <div className="rounded-xl bg-[#19191b] border border-[#ededed]/8 p-3 text-xs space-y-1">
            <div className="flex items-center justify-between text-[#85858b]">
              <span>Session</span>
              <span className="font-mono">Login-free</span>
            </div>
            <div className="font-medium text-[#ededed] truncate">
              {identity.displayName || 'Anonymous listener'}
            </div>
            {room.credentials && (
              <div className="text-[11px] font-mono text-[#e5a04d] truncate tabular-nums">
                Room {room.credentials.code}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-64 flex flex-col min-h-screen pb-32 md:pb-24">
        <header className="sticky top-0 z-20 h-14 bg-[#141415]/95 backdrop-blur-md border-b border-[#ededed]/8 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 md:hidden">
            <svg width="18" height="18" viewBox="0 0 20 20" fill="none" aria-hidden="true">
              <rect x="2" y="7" width="2.5" height="6" rx="1" fill="#ededed" />
              <rect x="6.5" y="4" width="2.5" height="12" rx="1" fill="#e5a04d" />
              <rect x="11" y="2" width="2.5" height="16" rx="1" fill="#ededed" />
              <rect x="15.5" y="6" width="2.5" height="8" rx="1" fill="#a1a1a6" />
            </svg>
            <span className="font-medium text-[15px] text-[#ededed]">SyncTune</span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-[#85858b]">
            <span>Listen together. Stay in sync.</span>
          </div>

          <div className="flex items-center gap-3 ml-auto">
            {room.credentials && (
              <NavLink
                to="/online-room"
                className="hidden sm:inline-flex items-center gap-2 px-2.5 h-8 rounded-lg bg-[#19191b] border border-[#ededed]/8 text-xs font-mono text-[#ededed] hover:bg-[#232325] transition-colors duration-150 tabular-nums"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#4cc38a]" />
                <span>{room.credentials.code}</span>
              </NavLink>
            )}

            <div className="inline-flex items-center gap-2 px-2.5 h-8 rounded-lg bg-[#19191b] border border-[#ededed]/8 text-xs text-[#a1a1a6]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  connectionStatus === 'online' ? 'bg-[#4cc38a]' : 'bg-[#e5a04d]'
                }`}
              />
              <span className="capitalize">{connectionStatus}</span>
            </div>

            <NavLink
              to="/settings"
              className="px-3 h-8 inline-flex items-center rounded-lg bg-[#19191b] hover:bg-[#232325] border border-[#ededed]/8 text-xs font-medium text-[#ededed] transition-colors duration-150 truncate max-w-[140px]"
            >
              {identity.displayName || 'Set name'}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <PlayerBar />

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0f0f10] border-t border-[#ededed]/8 flex items-center justify-around h-12 px-1">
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
                `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors duration-150 ${
                  isActive ? 'text-[#ededed]' : 'text-[#85858b]'
                }`
              }
            >
              <Icon className="w-4 h-4" strokeWidth={1.5} />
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
            className="pointer-events-auto bg-[#19191b] rounded-xl p-3.5 border border-[#ededed]/10 shadow-lg flex items-start gap-3"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                t.type === 'error'
                  ? 'bg-[#e5484d]'
                  : t.type === 'warning'
                    ? 'bg-[#e5a04d]'
                    : t.type === 'success'
                      ? 'bg-[#4cc38a]'
                      : 'bg-[#ededed]'
              }`}
            />
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium text-[#ededed]">{t.title}</div>
              {t.message && <p className="text-xs text-[#a1a1a6] mt-0.5">{t.message}</p>}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              className="text-[#85858b] hover:text-[#ededed] p-0.5 transition-colors duration-150"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

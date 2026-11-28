import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SyncTuneProvider } from './context/SyncTuneContext';
import { AppLayout } from './components/layout/AppLayout';
import { Home } from './pages/Home';
import { Dashboard } from './pages/Dashboard';
import { OnlineRoom } from './pages/OnlineRoom';
import { SharedQueuePage } from './pages/SharedQueuePage';
import { ChatPage } from './pages/ChatPage';
import { Settings } from './pages/Settings';

export function App() {
  return (
    <SyncTuneProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/online-room" element={<OnlineRoom />} />
            <Route path="/queue" element={<SharedQueuePage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </SyncTuneProvider>
  );
}

export default App;

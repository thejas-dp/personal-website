import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/shell/Shell';
import Home from './pages/Home';
import Lead from './pages/Lead';
import Inbox from './pages/Inbox';
import Autonomy from './pages/Autonomy';
import Notes from './pages/Notes';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lead" element={<Lead />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/autonomy" element={<Autonomy />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}

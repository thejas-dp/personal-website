import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/shell/Shell';
import Home from './pages/Home';
import Lead from './pages/Lead';
import Inbox from './pages/Inbox';
import Autonomy from './pages/Autonomy';
import Notes from './pages/Notes';
import Workflows from './pages/Workflows';
import Forecast from './pages/modules/Forecast';
import Territory from './pages/modules/Territory';
import SalesComp from './pages/modules/SalesComp';
import Blockers from './pages/modules/Blockers';
import Onboarding from './pages/modules/Onboarding';
import Coaching from './pages/modules/Coaching';
import Mobile from './pages/modules/Mobile';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lead" element={<Lead />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/autonomy" element={<Autonomy />} />
        <Route path="/notes" element={<Notes />} />
        <Route path="/workflows" element={<Workflows />} />
        <Route path="/forecast" element={<Forecast />} />
        <Route path="/territory" element={<Territory />} />
        <Route path="/salescomp" element={<SalesComp />} />
        <Route path="/blockers" element={<Blockers />} />
        <Route path="/onboarding" element={<Onboarding />} />
        <Route path="/coaching" element={<Coaching />} />
        <Route path="/mobile" element={<Mobile />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Shell>
  );
}

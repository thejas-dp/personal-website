import { Navigate, Route, Routes } from 'react-router-dom';
import { Shell } from './components/shell/Shell';
import Home from './pages/Home';
import Lead from './pages/Lead';
import Inbox from './pages/Inbox';
import Autonomy from './pages/Autonomy';
import Notes from './pages/Notes';
import Forecast from './pages/modules/Forecast';
import Territory from './pages/modules/Territory';
import SalesComp from './pages/modules/SalesComp';
import Blockers from './pages/modules/Blockers';
import Onboarding from './pages/modules/Onboarding';
import Coaching from './pages/modules/Coaching';
import Mobile from './pages/modules/Mobile';
import Pipeline from './pages/crm/Pipeline';
import Contacts from './pages/crm/Contacts';
import Companies from './pages/crm/Companies';
import Tasks from './pages/crm/Tasks';

export default function App() {
  return (
    <Shell>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/lead" element={<Lead />} />
        <Route path="/pipeline" element={<Pipeline />} />
        <Route path="/contacts" element={<Contacts />} />
        <Route path="/companies" element={<Companies />} />
        <Route path="/tasks" element={<Tasks />} />
        <Route path="/inbox" element={<Inbox />} />
        <Route path="/autonomy" element={<Autonomy />} />
        <Route path="/notes" element={<Notes />} />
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

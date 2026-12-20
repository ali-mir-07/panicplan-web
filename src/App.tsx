import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './pages/DashboardPage';
import { SetupPage } from './pages/SetupPage';
import { MaterialPage } from './pages/MaterialPage';
import { AnalyzingPage } from './pages/AnalyzingPage';
import { ErrorPage } from './pages/ErrorPage';
import { ReviewPage } from './pages/ReviewPage';
import { RatePage } from './pages/RatePage';
import { ResultPage } from './pages/ResultPage';
import { RescuePage } from './pages/RescuePage';
import { SchedulePage } from './pages/SchedulePage';
import { FocusPage } from './pages/FocusPage';
import { ProgressPage } from './pages/ProgressPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/plan/setup" element={<SetupPage />} />
      <Route path="/plan/material" element={<MaterialPage />} />
      <Route path="/plan/analyzing" element={<AnalyzingPage />} />
      <Route path="/plan/error" element={<ErrorPage />} />
      <Route path="/plan/review" element={<ReviewPage />} />
      <Route path="/plan/rate" element={<RatePage />} />
      <Route path="/plan/result" element={<ResultPage />} />
      <Route path="/plan/rescue" element={<RescuePage />} />
      <Route path="/schedule" element={<SchedulePage />} />
      <Route path="/focus" element={<FocusPage />} />
      <Route path="/progress" element={<ProgressPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { UserLayout } from './UserLayout';
import { UsersPage } from './pages/UsersPage';
import { WorkoutsPage } from './pages/WorkoutsPage';
import { DietsPage } from './pages/DietsPage';
import { ProgressPage } from './pages/ProgressPage';
import { applyTheme, getSavedTheme } from './theme';
import './styles.css';

// Motyw ustawiamy przed pierwszym renderem, żeby nie migotało.
applyTheme(getSavedTheme());

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<UsersPage />} />
        <Route path="/users/:userId" element={<UserLayout />}>
          <Route index element={<Navigate to="workouts" replace />} />
          <Route path="workouts" element={<WorkoutsPage />} />
          <Route path="diets" element={<DietsPage />} />
          <Route path="progress" element={<ProgressPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);

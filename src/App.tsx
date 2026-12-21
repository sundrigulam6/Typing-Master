import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';

// Load each page only when it is visited to keep the first screen lightweight.
const PrivacyPolicy = lazy(() => import('./pages/public/PrivacyPolicy.tsx'));
const TermsOfService = lazy(() => import('./pages/public/TermsOfService.tsx'));
const BadgesStreaks = lazy(() => import('./pages/student/BadgesStreaks.tsx'));
const Certificate = lazy(() => import('./pages/student/Certificate.tsx'));
const LanguageSelection = lazy(() => import('./pages/student/LanguageSelection.tsx'));
const LevelResult = lazy(() => import('./pages/student/LevelResult.tsx'));
const LevelsGrid = lazy(() => import('./pages/student/LevelsGrid.tsx'));
const ProfileSettings = lazy(() => import('./pages/student/ProfileSettings.tsx'));
const RoundsMap = lazy(() => import('./pages/student/RoundsMap.tsx'));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard.tsx'));
const SpeedTest = lazy(() => import('./pages/student/SpeedTest.tsx'));
const TypingPractice = lazy(() => import('./pages/student/TypingPractice.tsx'));
const TypingArcade = lazy(() => import('./pages/student/TypingArcade.tsx'));
const ProgressAnalytics = lazy(() => import('./pages/student/ProgressAnalytics.tsx'));
const UrduKeyboardGuide = lazy(() => import('./pages/student/UrduKeyboardGuide.tsx'));

function RootRedirect() {
  const { loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center" role="status">Preparing your student dashboard…</div>;
  return <Navigate to="/dashboard" replace />;
}

export default function App() {
  return (
    <ThemeProvider>
      <LanguageProvider>
        <AuthProvider>
          <BrowserRouter>
            <Suspense fallback={<div className="min-h-screen flex items-center justify-center" role="status">Loading page…</div>}>
            <Routes>
              <Route path="/" element={<RootRedirect />} />
              {/* Legacy authentication URLs now go straight to the student dashboard. */}
              <Route path="/sign-in" element={<Navigate to="/dashboard" replace />} />
              <Route path="/sign-up" element={<Navigate to="/dashboard" replace />} />
              <Route path="/forgot-password" element={<Navigate to="/dashboard" replace />} />
              <Route path="/reset-password" element={<Navigate to="/dashboard" replace />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />

              {/* Student Routes */}
              <Route
                path="/languages"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <LanguageSelection />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rounds"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <RoundsMap />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/rounds/:round"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <LevelsGrid />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/arcade"
                element={<ProtectedRoute allowedRoles={['student']}><TypingArcade /></ProtectedRoute>}
              />
              <Route
                path="/analytics"
                element={<ProtectedRoute allowedRoles={['student']}><ProgressAnalytics /></ProtectedRoute>}
              />
              <Route
                path="/urdu-keyboard"
                element={<ProtectedRoute allowedRoles={['student']}><UrduKeyboardGuide /></ProtectedRoute>}
              />
              <Route
                path="/speed-test"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <SpeedTest />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/play/:round/:level"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <TypingPractice />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/result/:round/:level"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <LevelResult />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/badges"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <BadgesStreaks />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/certificate"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <Certificate />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <ProfileSettings />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
            </Suspense>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

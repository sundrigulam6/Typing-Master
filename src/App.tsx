import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';

// Public legal pages
import PrivacyPolicy from './pages/public/PrivacyPolicy.tsx';
import TermsOfService from './pages/public/TermsOfService.tsx';

// Student Pages
import BadgesStreaks from './pages/student/BadgesStreaks.tsx';
import Certificate from './pages/student/Certificate.tsx';
import LanguageSelection from './pages/student/LanguageSelection.tsx';
import LevelResult from './pages/student/LevelResult.tsx';
import LevelsGrid from './pages/student/LevelsGrid.tsx';
import ProfileSettings from './pages/student/ProfileSettings.tsx';
import RoundsMap from './pages/student/RoundsMap.tsx';
import StudentDashboard from './pages/student/StudentDashboard.tsx';
import SpeedTest from './pages/student/SpeedTest.tsx';
import TypingPractice from './pages/student/TypingPractice.tsx';
import TypingArcade from './pages/student/TypingArcade.tsx';
import ProgressAnalytics from './pages/student/ProgressAnalytics.tsx';
import UrduKeyboardGuide from './pages/student/UrduKeyboardGuide.tsx';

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
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

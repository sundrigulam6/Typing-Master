import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute.tsx';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { LanguageProvider } from './context/LanguageContext.tsx';
import { ThemeProvider } from './context/ThemeContext.tsx';

// Public Pages
import ForgotPassword from './pages/public/ForgotPassword.tsx';
import ResetPassword from './pages/public/ResetPassword.tsx';
import NotFound from './pages/public/NotFound.tsx';
import SignIn from './pages/public/SignIn.tsx';
import SignUp from './pages/public/SignUp.tsx';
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
import TypingPractice from './pages/student/TypingPractice.tsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center" role="status">Loading your secure session…</div>;
  if (!user) return <Navigate to="/sign-in" replace />;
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
              <Route path="/sign-in" element={<SignIn />} />
              <Route path="/sign-up" element={<SignUp />} />
              <Route path="/privacy" element={<PrivacyPolicy />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms" element={<TermsOfService />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />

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

              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}

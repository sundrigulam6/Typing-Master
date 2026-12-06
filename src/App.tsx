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
import JoinClass from './pages/student/JoinClass.tsx';
import LanguageSelection from './pages/student/LanguageSelection.tsx';
import Leaderboard from './pages/student/Leaderboard.tsx';
import LevelResult from './pages/student/LevelResult.tsx';
import LevelsGrid from './pages/student/LevelsGrid.tsx';
import ProfileSettings from './pages/student/ProfileSettings.tsx';
import RoundsMap from './pages/student/RoundsMap.tsx';
import StudentDashboard from './pages/student/StudentDashboard.tsx';
import TypingPractice from './pages/student/TypingPractice.tsx';

// Teacher Pages
import ClassDetail from './pages/teacher/ClassDetail.tsx';
import CreateClass from './pages/teacher/CreateClass.tsx';
import StudentReport from './pages/teacher/StudentReport.tsx';
import TeacherDashboard from './pages/teacher/TeacherDashboard.tsx';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard.tsx';
import Analytics from './pages/admin/Analytics.tsx';
import ManageBadges from './pages/admin/ManageBadges.tsx';
import ManageLanguagesContent from './pages/admin/ManageLanguagesContent.tsx';
import ManageRoundsLevels from './pages/admin/ManageRoundsLevels.tsx';
import ManageUsers from './pages/admin/ManageUsers.tsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center" role="status">Loading your secure session…</div>;
  if (!user) return <Navigate to="/sign-in" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'teacher') return <Navigate to="/teacher" replace />;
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
                  <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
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
                path="/leaderboard"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <Leaderboard />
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
                path="/join-class"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <JoinClass />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['student', 'teacher', 'admin']}>
                    <ProfileSettings />
                  </ProtectedRoute>
                }
              />

              {/* Teacher Routes */}
              <Route
                path="/teacher"
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                    <TeacherDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/classes/new"
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                    <CreateClass />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/classes/:id"
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                    <ClassDetail />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/teacher/students/:id"
                element={
                  <ProtectedRoute allowedRoles={['teacher', 'admin']}>
                    <StudentReport />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/users"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageUsers />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/languages"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageLanguagesContent />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/rounds-levels"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageRoundsLevels />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/badges"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <ManageBadges />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/analytics"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <Analytics />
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

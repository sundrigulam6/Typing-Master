import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import type { UserRole } from '../types/database.ts';

export function ProtectedRoute({ children, allowedRoles }: { children: React.ReactNode; allowedRoles?: UserRole[] }) {
  const { user, loading, authError } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center bg-light-bg dark:bg-dark-bg" role="status">Preparing your student dashboard…</div>;
  if (!user) return (
    <div className="min-h-screen flex items-center justify-center bg-light-bg dark:bg-dark-bg p-6">
      <div className="max-w-lg rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-6 space-y-3">
        <h1 className="text-headline-md font-bold">Student session could not start</h1>
        <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
          {authError || 'Please check the Supabase anonymous sign-in setting and try again.'}
        </p>
        <p className="text-body-sm text-light-text-muted dark:text-dark-text-muted">
          In Supabase, open Authentication → Sign In / Providers and enable Anonymous Sign-Ins.
        </p>
      </div>
    </div>
  );
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback = user.role === 'admin' ? '/admin' : user.role === 'teacher' ? '/teacher' : '/dashboard';
    return <Navigate to={fallback} replace />;
  }
  return <>{children}</>;
}

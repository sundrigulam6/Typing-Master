import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

export default function SignUp() {
  const { signUp, signInGoogle } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signUp({ fullName, email, password, role });
    setSubmitting(false);
    if (res.error || !res.profile) {
      setError(res.error || 'Could not create account.');
      return;
    }
    navigate(res.profile.role === 'teacher' ? '/teacher' : '/languages', { replace: true });
  };

  const handleGoogle = async () => {
    setError(null);
    const res = await signInGoogle();
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.profile) {
      navigate('/languages', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col justify-center items-center p-md sm:p-xl">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-center gap-2.5">
          <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center">
            <span className="material-symbols-outlined text-[22px]">keyboard</span>
          </div>
          <span className="text-headline-md font-bold">{t.appName}</span>
        </div>

        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg sm:p-xl shadow-sm space-y-5">
          <div className="space-y-1">
            <h1 className="text-headline-md font-bold">{t.auth.signUpTitle}</h1>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
              {t.auth.signUpSubtitle}
            </p>
          </div>

          <SupabaseNotice />

          {error && (
            <div
              role="alert"
              className="p-3 rounded-md bg-error-tint dark:bg-red-950/40 border border-error/30 text-error dark:text-red-300 text-body-sm"
            >
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface-alt hover:bg-light-surface-alt text-label-lg"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">account_circle</span>
            <span>{t.auth.continueGoogle}</span>
          </button>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="signup-name" className="block text-label-lg">
                {t.auth.fullName}
              </label>
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.auth.fullName}
                className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="block text-label-lg">
                {t.auth.email}
              </label>
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="block text-label-lg">
                {t.auth.password}
              </label>
              <input
                id="signup-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 6 characters"
                className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-2">
              <div className="text-label-lg">{t.auth.roleLabel}</div>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('student')}
                  className={`p-3 rounded-md border text-start transition-colors ${
                    role === 'student'
                      ? 'border-primary bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                      : 'border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] block mb-1">person</span>
                  <span className="text-label-lg">{t.auth.roleStudent}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRole('teacher')}
                  className={`p-3 rounded-md border text-start transition-colors ${
                    role === 'teacher'
                      ? 'border-primary bg-primary-tint text-primary dark:bg-primary/20 dark:text-blue-300'
                      : 'border-light-border dark:border-dark-border bg-light-surface-alt dark:bg-dark-surface-alt'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] block mb-1">school</span>
                  <span className="text-label-lg">{t.auth.roleTeacher}</span>
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg transition-colors"
            >
              {submitting ? t.common.loading : t.auth.signUpBtn}
            </button>
          </form>

          <p className="text-center text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
            {t.auth.hasAccount}{' '}
            <Link to="/sign-in" className="text-primary font-semibold hover:underline">
              {t.auth.signInBtn}
            </Link>
          </p>
        </div>
        <footer className="flex justify-center gap-5 text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
          <Link className="hover:text-primary underline-offset-4 hover:underline" to="/privacy-policy">Privacy Policy</Link>
          <Link className="hover:text-primary underline-offset-4 hover:underline" to="/terms">Terms of Service</Link>
        </footer>
      </div>
    </div>
  );
}

import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';

export default function SignIn() {
  const { signIn, signInGoogle } = useAuth();
  const { t } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [googleSubmitting, setGoogleSubmitting] = useState(false);

  const redirectForRole = () => navigate('/dashboard', { replace: true });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signIn(email, password);
    setSubmitting(false);
    if (res.error || !res.profile) {
      setError(res.error || 'Sign in failed.');
      return;
    }
    redirectForRole();
  };

  const handleGoogle = async () => {
    if (googleSubmitting) return;
    setError(null);
    setGoogleSubmitting(true);
    try {
      const res = await signInGoogle();
      if (res.error) {
        setError(res.error);
        setGoogleSubmitting(false);
        return;
      }
      if (res.profile) {
        redirectForRole();
        return;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in could not start. Please try again.');
      setGoogleSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col lg:flex-row">
      <div className="hidden lg:flex lg:w-5/12 xl:w-1/2 bg-primary text-on-primary p-2xl flex-col justify-between relative overflow-hidden">
        <div className="flex items-center gap-3 relative z-10">
          <div className="w-11 h-11 rounded-md bg-white/15 flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">keyboard</span>
          </div>
          <span className="text-headline-md font-bold">{t.appName}</span>
        </div>

        <div className="space-y-6 max-w-lg relative z-10">
          <h1 className="text-display-lg leading-tight font-bold">{t.tagline}</h1>
          <p className="text-body-lg text-blue-100">
            Practice across 12 languages with 10 structured rounds, 150 progressive levels, live
            WPM feedback, personal progress, and daily achievements.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4">
            <div className="p-4 rounded-lg bg-white/10">
              <div className="text-headline-md font-bold tabular-nums">12</div>
              <div className="text-body-sm text-blue-100">Languages</div>
            </div>
            <div className="p-4 rounded-lg bg-white/10">
              <div className="text-headline-md font-bold tabular-nums">150</div>
              <div className="text-body-sm text-blue-100">Levels / Lang</div>
            </div>
            <div className="p-4 rounded-lg bg-white/10">
              <div className="text-headline-md font-bold tabular-nums">RTL</div>
              <div className="text-body-sm text-blue-100">Urdu & Arabic</div>
            </div>
          </div>
        </div>

        <div className="text-body-sm text-blue-100 relative z-10">
          Touch Typing Curriculum · Student Learning
        </div>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center p-md sm:p-xl">
        <div className="w-full max-w-md space-y-6">
          <div className="flex items-center justify-between lg:justify-end">
            <div className="flex items-center gap-2 lg:hidden">
              <div className="w-9 h-9 rounded-md bg-primary text-on-primary flex items-center justify-center">
                <span className="material-symbols-outlined text-[20px]">keyboard</span>
              </div>
              <span className="text-title-lg font-bold">{t.appName}</span>
            </div>
            <button
              type="button"
              onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
              aria-label={resolvedTheme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-pressed={resolvedTheme === 'dark'}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-full border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface text-light-text-secondary dark:text-dark-text-secondary hover:border-primary transition-colors"
            >
              <span className="material-symbols-outlined text-[20px]">
                {resolvedTheme === 'dark' ? 'light_mode' : 'dark_mode'}
              </span>
              <span className="text-label-md">{resolvedTheme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
            </button>
          </div>

          <div className="auth-animated-border bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg sm:p-xl shadow-sm space-y-5">
            <div className="space-y-1">
              <h2 className="text-headline-md font-bold">{t.auth.signInTitle}</h2>
              <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                {t.auth.signInSubtitle}
              </p>
            </div>

            <SupabaseNotice />

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md bg-error-tint dark:bg-red-950/40 border border-error/30 text-error dark:text-red-300 text-body-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">error</span>
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogle}
              disabled={googleSubmitting}
              aria-busy={googleSubmitting}
              className="w-full flex items-center justify-center gap-2.5 px-4 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface-alt hover:bg-light-surface-alt dark:hover:bg-dark-border/40 text-label-lg transition-colors"
            >
              <span className="material-symbols-outlined text-[20px] text-primary">account_circle</span>
              <span>{googleSubmitting ? 'Connecting to Google…' : t.auth.continueGoogle}</span>
            </button>

            <div className="relative flex items-center py-1">
              <div className="flex-grow border-t border-light-border dark:border-dark-border" />
              <span className="mx-3 text-label-md text-light-text-muted dark:text-dark-text-muted uppercase">or</span>
              <div className="flex-grow border-t border-light-border dark:border-dark-border" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="signin-email" className="block text-label-lg">{t.auth.email}</label>
                <input
                  id="signin-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@email.com"
                  autoComplete="email"
                  className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="signin-password" className="block text-label-lg">{t.auth.password}</label>
                  <Link to="/forgot-password" className="text-label-md text-primary hover:underline">
                    {t.auth.forgotLink}
                  </Link>
                </div>
                <div className="relative">
                  <input
                    id="signin-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full px-3.5 py-2.5 pr-12 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-2 inline-flex items-center justify-center w-9 text-light-text-secondary dark:text-dark-text-secondary hover:text-primary rounded-md focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? 'visibility_off' : 'visibility'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg transition-colors"
              >
                {submitting ? t.common.loading : t.auth.signInBtn}
              </button>
            </form>

            <p className="text-center text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
              {t.auth.noAccount}{' '}
              <Link to="/sign-up" className="text-primary font-semibold hover:underline">{t.auth.signUpBtn}</Link>
            </p>
          </div>
          <footer className="flex justify-center gap-5 text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
            <Link className="hover:text-primary underline-offset-4 hover:underline" to="/privacy-policy">Privacy Policy</Link>
            <Link className="hover:text-primary underline-offset-4 hover:underline" to="/terms">Terms of Service</Link>
          </footer>
        </div>
      </div>
    </div>
  );
}

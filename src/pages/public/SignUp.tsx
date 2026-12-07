import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SupabaseNotice } from '../../components/SupabaseNotice.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useTheme } from '../../context/ThemeContext.tsx';

export default function SignUp() {
  const { signUp, signInGoogle } = useAuth();
  const { t } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emailConfirmationSent, setEmailConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await signUp({ fullName, email, password, role: 'student' });
    setSubmitting(false);
    if (res.error === 'Please check your email to confirm your account, then sign in.') {
      setEmailConfirmationSent(true);
      return;
    }
    if (res.error || !res.profile) {
      setError(res.error || 'Could not create account.');
      return;
    }
    navigate('/languages', { replace: true });
  };

  const handleGoogle = async () => {
    setError(null);
    const res = await signInGoogle();
    if (res.error) {
      setError(res.error);
      return;
    }
    if (res.profile) navigate('/languages', { replace: true });
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col justify-center items-center p-md sm:p-xl">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center justify-center gap-2.5">
            <div className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">keyboard</span>
            </div>
            <span className="text-headline-md font-bold">{t.appName}</span>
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
            <h1 className="text-headline-md font-bold">{t.auth.signUpTitle}</h1>
            <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">{t.auth.signUpSubtitle}</p>
          </div>

          <SupabaseNotice />

          {emailConfirmationSent ? (
            <div role="status" className="space-y-4 rounded-lg border border-primary/30 bg-primary-tint/50 dark:bg-primary/10 p-4">
              <div className="flex items-center gap-2 text-primary font-semibold">
                <span className="material-symbols-outlined">mark_email_read</span>
                <span>Check your email</span>
              </div>
              <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
                Your account has been created. We sent a confirmation link to <strong>{email.trim()}</strong>.
                Open that email and confirm your address, then return here to sign in.
              </p>
              <Link to="/sign-in" className="inline-flex text-primary font-semibold hover:underline">Go to sign in</Link>
              <p className="text-caption text-light-text-muted dark:text-dark-text-muted">If you do not see the email, check your spam folder. If signup emails are not configured for public addresses, the site owner needs to set up custom SMTP.</p>
            </div>
          ) : (
            <>
          {error && (
            <div role="alert" className="p-3 rounded-md bg-error-tint dark:bg-red-950/40 border border-error/30 text-error dark:text-red-300 text-body-sm">
              {error}
            </div>
          )}

          <button
            type="button"
            onClick={handleGoogle}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface-alt hover:bg-light-surface-alt dark:hover:bg-dark-border/40 text-label-lg transition-colors"
          >
            <span className="material-symbols-outlined text-[20px] text-primary">account_circle</span>
            <span>{t.auth.continueGoogle}</span>
          </button>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="signup-name" className="block text-label-lg">{t.auth.fullName}</label>
              <input
                id="signup-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.auth.fullName}
                autoComplete="name"
                className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-email" className="block text-label-lg">{t.auth.email}</label>
              <input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@email.com"
                autoComplete="email"
                className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="signup-password" className="block text-label-lg">{t.auth.password}</label>
              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 8 characters"
                  autoComplete="new-password"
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
              {submitting ? t.common.loading : t.auth.signUpBtn}
            </button>
          </form>


            </>
          )}

          <p className="text-center text-body-sm text-light-text-secondary dark:text-dark-text-secondary">
            {t.auth.hasAccount}{' '}
            <Link to="/sign-in" className="text-primary font-semibold hover:underline">{t.auth.signInBtn}</Link>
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

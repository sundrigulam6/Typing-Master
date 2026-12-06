import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { isSupabaseConfigured, siteUrl, supabase } from '../../lib/supabaseClient.ts';

export default function ForgotPassword() {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setError('Password reset is temporarily unavailable because authentication is not configured.');
      return;
    }
    setSubmitting(true);
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${siteUrl || window.location.origin}/reset-password`,
    });
    setSubmitting(false);
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  };

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex flex-col justify-center items-center p-md">
      <div className="w-full max-w-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-lg sm:p-xl shadow-sm space-y-5">
        <div className="space-y-1">
          <h1 className="text-headline-md font-bold">{t.auth.forgotTitle}</h1>
          <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">{t.auth.forgotSubtitle}</p>
        </div>
        {error && <div role="alert" className="p-3 rounded-md bg-error-tint text-error text-body-sm">{error}</div>}
        {sent ? (
          <div role="status" className="p-4 rounded-md bg-success-tint dark:bg-green-950/40 text-success dark:text-green-300 text-body-sm space-y-2">
            <div className="font-semibold flex items-center gap-1.5"><span className="material-symbols-outlined text-[18px]">mark_email_read</span><span>{t.auth.resetSent}</span></div>
            <p>Check your inbox for a secure password reset link.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="reset-email" className="block text-label-lg">{t.auth.email}</label>
              <input id="reset-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@email.com" className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg text-body-md focus:outline-none focus:ring-2 focus:ring-primary" />
            </div>
            <button type="submit" disabled={submitting} className="w-full py-2.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg disabled:opacity-60">{submitting ? 'Sending…' : t.auth.sendResetBtn}</button>
          </form>
        )}
        <div className="text-center"><Link to="/sign-in" className="text-label-lg text-primary hover:underline">{t.auth.backToSignIn}</Link></div>
      </div>
    </div>
  );
}

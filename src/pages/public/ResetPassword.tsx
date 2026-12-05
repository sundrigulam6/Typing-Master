import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { supabase } from '../../lib/supabaseClient.ts';

export default function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (password.length < 8) { setError('Use at least 8 characters for your new password.'); return; }
    if (password !== confirm) { setError('The passwords do not match.'); return; }
    if (!supabase) { setError('Authentication is not configured.'); return; }
    setSubmitting(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);
    if (updateError) { setError(updateError.message); return; }
    setSaved(true);
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary p-md">
      <section className="w-full max-w-md rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-lg sm:p-xl shadow-sm space-y-5">
        <div className="space-y-1"><h1 className="text-headline-md font-bold">Choose a new password</h1><p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Set a new password for your Typing Master account.</p></div>
        {error && <div role="alert" className="p-3 rounded-md bg-error-tint text-error text-body-sm">{error}</div>}
        {saved ? <div role="status" className="space-y-3"><p className="text-body-md">Your password has been updated.</p><Link className="text-primary hover:underline" to="/sign-in">Return to sign in</Link></div> : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block text-label-lg" htmlFor="new-password">New password</label>
            <input id="new-password" type="password" minLength={8} required autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg" />
            <label className="block text-label-lg" htmlFor="confirm-password">Confirm new password</label>
            <input id="confirm-password" type="password" minLength={8} required autoComplete="new-password" value={confirm} onChange={e => setConfirm(e.target.value)} className="w-full px-3.5 py-2.5 rounded-md border border-light-border dark:border-dark-border bg-light-bg dark:bg-dark-bg" />
            <button disabled={submitting} className="w-full py-2.5 rounded-md bg-primary text-on-primary disabled:opacity-60" type="submit">{submitting ? 'Updating…' : 'Update password'}</button>
          </form>
        )}
      </section>
    </main>
  );
}

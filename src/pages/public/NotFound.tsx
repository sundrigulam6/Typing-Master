import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';

export default function NotFound() {
  const { user } = useAuth();
  const { t } = useLanguage();

  const homeTarget = !user
    ? '/sign-in'
    : user.role === 'admin'
      ? '/admin'
      : user.role === 'teacher'
        ? '/teacher'
        : '/dashboard';

  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text-primary dark:text-dark-text-primary flex items-center justify-center p-lg">
      <div className="max-w-md w-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-5 shadow-sm">
        <div className="w-16 h-16 mx-auto rounded-full bg-primary-tint dark:bg-primary/20 text-primary flex items-center justify-center">
          <span className="material-symbols-outlined text-[34px]">search_off</span>
        </div>
        <div className="space-y-1">
          <div className="text-label-sm uppercase tracking-widest text-primary">404</div>
          <h1 className="text-headline-lg font-bold">{t.common.notFoundTitle}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.common.notFoundDesc}
          </p>
        </div>
        <Link
          to={homeTarget}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
        >
          <span className="material-symbols-outlined text-[18px]">home</span>
          <span>{user ? t.common.goHome : t.auth.backToSignIn}</span>
        </Link>
      </div>
    </div>
  );
}

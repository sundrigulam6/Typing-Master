import { useState } from 'react';
import { Link } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import { StudentShell } from '../../components/AppShell.tsx';
import { ToastBanner } from '../../components/ToastBanner.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useLanguage } from '../../context/LanguageContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';
import { issueOrGetCertificate } from '../../lib/appStore.ts';
import { isCertificateUnlocked } from '../../lib/typingEngine.ts';

export default function Certificate() {
  const { user } = useAuth();
  const { t, activeLanguage, activeLangCode } = useLanguage();
  const store = useAppStore();
  const [toast, setToast] = useState<string | null>(null);

  const userProgress = store.progress.filter(
    (p) => p.user_id === user?.id && p.language_code === activeLangCode,
  );
  const passedCount = new Set(
    userProgress.filter((p) => p.best_stars >= 1).map((p) => `${p.round_number}-${p.level_number}`),
  ).size;
  const unlocked = isCertificateUnlocked(userProgress, activeLangCode);

  const existingCert = store.certificates.find(
    (c) => c.user_id === user?.id && c.language_code === activeLangCode,
  );

  const handleDownloadPdf = () => {
    if (!user) return;
    const res = issueOrGetCertificate(user.id, activeLangCode);
    const cert = res.certificate ?? existingCert;
    if (!cert) return;

    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, 842, 595, 'F');
    doc.setDrawColor(37, 99, 235);
    doc.setLineWidth(4);
    doc.rect(28, 28, 786, 539);

    doc.setFontSize(14);
    doc.setTextColor(37, 99, 235);
    doc.text('TYPING MASTER', 421, 95, { align: 'center' });

    doc.setFontSize(28);
    doc.setTextColor(15, 23, 42);
    doc.text('Certificate of Touch Typing Mastery', 421, 155, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text('Proudly awarded to', 421, 215, { align: 'center' });

    doc.setFontSize(30);
    doc.setTextColor(15, 23, 42);
    doc.text(user.full_name, 421, 265, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(71, 85, 105);
    doc.text(
      `For successfully completing all 10 rounds (150 levels) in ${activeLanguage.name_english}`,
      421,
      320,
      { align: 'center' },
    );

    doc.setFontSize(13);
    doc.setTextColor(15, 23, 42);
    doc.text(
      `Total Stars: ${cert.total_stars ?? 0}/450   ·   Avg Speed: ${cert.average_wpm ?? 0} WPM   ·   Accuracy: ${cert.average_accuracy ?? 0}%`,
      421,
      380,
      { align: 'center' },
    );

    doc.setFontSize(11);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Certificate ID: ${cert.certificate_code}   ·   Issued: ${new Date(cert.issued_at).toLocaleDateString()}`,
      421,
      490,
      { align: 'center' },
    );

    doc.save(`Typing-Master-${activeLanguage.code}-Certificate.pdf`);
    setToast('PDF certificate downloaded.');
  };

  const handleCopyShareLink = async () => {
    const shareUrl = `${window.location.origin}/certificate?lang=${activeLangCode}&user=${user?.id ?? ''}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setToast(t.common.copied);
    } catch {
      setToast(shareUrl);
    }
  };

  return (
    <StudentShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="space-y-1">
          <h1 className="text-headline-lg font-bold">{t.certificate.title}</h1>
          <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
            {t.certificate.subtitle}
          </p>
        </div>

        {unlocked ? (
          <div className="bg-light-surface dark:bg-dark-surface border-2 border-primary rounded-xl p-xl text-center space-y-6 shadow-md">
            <div className="w-16 h-16 mx-auto rounded-full bg-amber-tint text-star-amber flex items-center justify-center">
              <span className="material-symbols-outlined text-[36px] icon-filled">
                workspace_premium
              </span>
            </div>

            <div className="space-y-2">
              <div className="text-label-sm uppercase tracking-widest text-primary">
                {t.appName}
              </div>
              <h2 className="text-headline-lg font-bold">{t.certificate.unlockedTitle}</h2>
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                {t.certificate.awardedTo}
              </p>
              <div className="text-display-lg font-bold text-primary">{user?.full_name}</div>
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                {t.certificate.forCompleting} {activeLanguage.flag_emoji}{' '}
                <span className="font-semibold text-light-text-primary dark:text-dark-text-primary">
                  {activeLanguage.name_native} ({activeLanguage.name_english})
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadPdf}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
              >
                <span className="material-symbols-outlined text-[18px]">download</span>
                <span>{t.certificate.downloadPdf}</span>
              </button>
              <button
                type="button"
                onClick={handleCopyShareLink}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-light-border dark:border-dark-border text-label-lg"
              >
                <span className="material-symbols-outlined text-[18px]">share</span>
                <span>{t.certificate.shareLink}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-xl p-xl text-center space-y-5">
            <div className="w-16 h-16 mx-auto rounded-full bg-light-surface-alt dark:bg-dark-surface-alt text-light-text-muted flex items-center justify-center">
              <span className="material-symbols-outlined text-[32px]">lock</span>
            </div>
            <div className="space-y-1">
              <h2 className="text-headline-md font-bold">
                {activeLanguage.flag_emoji} {activeLanguage.name_native} · {t.common.locked}
              </h2>
              <p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">
                {t.certificate.keepGoing}
              </p>
            </div>

            <div className="max-w-md mx-auto space-y-2">
              <div className="flex justify-between text-label-md tabular-nums">
                <span>{t.certificate.lockedProgress}</span>
                <span className="font-bold">{passedCount} / 150</span>
              </div>
              <div className="w-full h-3 rounded-full bg-light-surface-alt dark:bg-dark-surface-alt overflow-hidden">
                <div
                  className="h-full bg-primary rounded-full"
                  style={{ width: `${Math.round((passedCount / 150) * 100)}%` }}
                />
              </div>
            </div>

            <Link
              to="/rounds"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-primary hover:bg-primary-hover text-on-primary text-label-lg"
            >
              <span>{t.dashboard.viewAllRounds}</span>
            </Link>
          </div>
        )}
      </div>

      <ToastBanner message={toast} onClose={() => setToast(null)} />
    </StudentShell>
  );
}

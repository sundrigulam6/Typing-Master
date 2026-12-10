import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { KeyboardVisualizer } from '../../components/KeyboardVisualizer.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { getKeyboardRows } from '../../lib/keyboardLayouts.ts';

export default function UrduKeyboardGuide() {
  const { user } = useAuth();
  const rows = getKeyboardRows('qwerty','ur');
  return <StudentShell><div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-headline-lg font-bold">Urdu Standard Keyboard</h1><p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">Urdu keyboard reference based on the layout screenshot you provided.</p></div><Link to="/dashboard" className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border">Back to dashboard</Link></div>
    <section className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 space-y-3"><h2 className="text-title-lg font-bold">On-screen Urdu keyboard</h2><p className="text-sm text-light-text-secondary dark:text-dark-text-secondary">The key labels show the Urdu characters assigned to the QWERTY physical key positions. Shift characters are shown on the upper corner where available.</p><KeyboardVisualizer nextChar="ا" layout="qwerty" languageCode="ur" showKeyboard showFingerGuide nextKeyLabel="Example key" /></section>
    <section className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 space-y-4"><h2 className="text-title-lg font-bold">Urdu key map</h2>{rows.slice(0,3).map((row,index)=><div key={index}><div className="text-label-sm text-light-text-secondary mb-2">{['Top letter row','Home row','Bottom letter row'][index]}</div><div className="grid grid-cols-5 sm:grid-cols-10 gap-2">{row.map(cell=><div key={cell.code} className="rounded-lg bg-light-surface-alt dark:bg-dark-surface-alt p-2 text-center border border-light-border dark:border-dark-border"><div className="text-xs text-light-text-muted">{cell.code.toUpperCase()}</div><div className="text-xl font-bold" dir="rtl">{cell.label}</div>{cell.shiftLabel&&<div className="text-xs text-primary" dir="rtl">Shift: {cell.shiftLabel}</div>}</div>)}</div></div>)}</section>
    <section className="rounded-xl border border-amber-400/40 bg-amber-50 dark:bg-amber-950/20 p-4 text-sm text-amber-900 dark:text-amber-100"><strong>Important:</strong> Your Windows input language must be set to the matching Urdu Standard/InPage-compatible layout. This visual guide does not install or change Windows keyboard settings.</section>
  </div></StudentShell>;
}

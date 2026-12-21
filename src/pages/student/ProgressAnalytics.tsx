import { Link } from 'react-router-dom';
import { StudentShell } from '../../components/AppShell.tsx';
import { useAuth } from '../../context/AuthContext.tsx';
import { useAppStore } from '../../hooks/useAppStore.ts';

function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
}

export default function ProgressAnalytics() {
  const { user } = useAuth();
  const store = useAppStore();
  const now = new Date();
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - 29);
  cutoff.setHours(0,0,0,0);
  const sessions = store.sessions.filter((s) => s.user_id === user?.id && new Date(s.created_at) >= cutoff);
  const challengeResults = store.challengeResults.filter((r) => r.user_id === user?.id && new Date(r.completed_at) >= cutoff);
  const days = Array.from({length:30},(_,i)=>{
    const date=new Date(cutoff); date.setDate(cutoff.getDate()+i);
    const key=dateKey(date);
    const daySessions=sessions.filter((s)=>dateKey(new Date(s.created_at))===key);
    const wpm=daySessions.length?Math.round(daySessions.reduce((n,s)=>n+s.wpm,0)/daySessions.length):0;
    const accuracy=daySessions.length?Math.round(daySessions.reduce((n,s)=>n+s.accuracy,0)/daySessions.length):0;
    return {key,label:date.toLocaleDateString(undefined,{day:'numeric',month:'short'}),wpm,accuracy,count:daySessions.length};
  });
  const totalSeconds=sessions.reduce((n,s)=>n+s.duration_seconds,0);
  const avgWpm=sessions.length?Math.round(sessions.reduce((n,s)=>n+s.wpm,0)/sessions.length):0;
  const avgAccuracy=sessions.length?Math.round(sessions.reduce((n,s)=>n+s.accuracy,0)/sessions.length):0;
  const bestWpm=sessions.length?Math.max(...sessions.map(s=>s.wpm)):0;
  const maxWpm=Math.max(1,...days.map(d=>d.wpm));
  return <StudentShell><div className="space-y-6">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-headline-lg font-bold">30-Day Analytics</h1><p className="text-body-md text-light-text-secondary dark:text-dark-text-secondary">Your completed lesson practice over the last 30 days.</p></div><Link to="/dashboard" className="px-4 py-2 rounded-md border border-light-border dark:border-dark-border">Back to dashboard</Link></div>
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {[['Sessions',String(sessions.length)],['Average WPM',String(avgWpm)],['Average accuracy',avgAccuracy+'%'],['Practice time',Math.round(totalSeconds/60)+' min']].map(([label,value])=><div key={label} className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-4"><div className="text-label-sm text-light-text-secondary">{label}</div><div className="text-headline-lg font-bold mt-1 tabular-nums">{value}</div></div>)}
    </section>
    <section className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 space-y-4">
      <div className="flex flex-wrap justify-between gap-2"><div><h2 className="text-title-lg font-bold">Daily typing speed</h2><p className="text-body-sm text-light-text-secondary">Average WPM for each day</p></div><div className="text-sm font-semibold">Best: {bestWpm} WPM</div></div>
      <div className="grid grid-cols-10 sm:grid-cols-15 lg:grid-cols-30 gap-1 items-end h-44">
        {days.map((day)=><div key={day.key} title={day.key+`: ${day.wpm} WPM, ${day.accuracy}% accuracy, ${day.count} sessions`} className="h-full flex flex-col justify-end items-center min-w-0"><div className="w-full rounded-t-sm bg-primary/80" style={{height:day.wpm?`${Math.max(3,day.wpm/maxWpm*100)}%`:'2px'}}/><span className="hidden lg:block text-[9px] text-light-text-muted mt-1">{day.label.split(' ')[0]}</span></div>)}
      </div>
      <div className="text-xs text-light-text-muted">Hover or tap a bar to see the date, WPM, accuracy and session count.</div>
    </section>
    <section className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 space-y-3"><h2 className="text-title-lg font-bold">Daily detail</h2><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left border-b border-light-border dark:border-dark-border"><th className="py-2">Date</th><th className="py-2">Sessions</th><th className="py-2">Avg WPM</th><th className="py-2">Accuracy</th></tr></thead><tbody>{days.filter(d=>d.count>0).slice().reverse().map(d=><tr key={d.key} className="border-b border-light-border/60 dark:border-dark-border/60"><td className="py-2">{d.label}</td><td>{d.count}</td><td>{d.wpm}</td><td>{d.accuracy}%</td></tr>)}</tbody></table></div>{sessions.length===0&&<p className="text-sm text-light-text-secondary">No lesson sessions in the last 30 days yet. Complete a lesson and your chart will appear here.</p>}</section>
    <section className="rounded-xl border border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface p-5 space-y-3">
      <div>
        <h2 className="text-title-lg font-bold">Speed Test & Arcade history</h2>
        <p className="text-body-sm text-light-text-secondary dark:text-dark-text-secondary">Completed timed challenges from the last 30 days.</p>
      </div>
      {challengeResults.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-left border-b border-light-border dark:border-dark-border"><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Activity</th><th className="py-2 pr-3">Language</th><th className="py-2 pr-3">Duration</th><th className="py-2 pr-3">WPM</th><th className="py-2">Accuracy</th></tr></thead>
            <tbody>
              {challengeResults.slice().sort((a,b)=>new Date(b.completed_at).getTime()-new Date(a.completed_at).getTime()).map((result)=>(
                <tr key={result.id} className="border-b border-light-border/60 dark:border-dark-border/60">
                  <td className="py-2 pr-3 whitespace-nowrap">{new Date(result.completed_at).toLocaleDateString()}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{result.activity === 'speed_test' ? 'Speed Test' : 'Typing Arcade'}</td>
                  <td className="py-2 pr-3">{result.language_code.toUpperCase()}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{Math.round(result.duration_seconds / 60 * 10) / 10} min</td>
                  <td className="py-2 pr-3">{result.wpm}</td>
                  <td className="py-2">{result.accuracy}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <p className="text-sm text-light-text-secondary">No Speed Test or Arcade results in the last 30 days yet.</p>}
    </section>
  </div></StudentShell>;
}

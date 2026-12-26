import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';

interface ClassroomTimerProps {
  externalSignal?: { phase: 'theory' | 'practice'; nonce: number } | null;
}

export function ClassroomTimer({ externalSignal }: ClassroomTimerProps) {
  const [phase, setPhase] = useState<'theory' | 'practice'>('theory');
  const [remaining, setRemaining] = useState(300);
  const [running, setRunning] = useState(false);

  const total = phase === 'theory' ? 300 : 900;

  useEffect(() => {
    if (!externalSignal) return;
    setPhase(externalSignal.phase);
    setRemaining(externalSignal.phase === 'theory' ? 300 : 900);
    setRunning(true);
  }, [externalSignal]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev > 1) return prev - 1;
        if (phase === 'theory') {
          setPhase('practice');
          return 900;
        }
        setRunning(false);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, phase]);

  const switchPhase = (nextPhase: 'theory' | 'practice') => {
    setRunning(false);
    setPhase(nextPhase);
    setRemaining(nextPhase === 'theory' ? 300 : 900);
  };

  const toggleRun = () => {
    if (remaining === 0) {
      setRemaining(total);
    }
    setRunning((prev) => !prev);
  };

  const mins = String(Math.floor(remaining / 60)).padStart(2, '0');
  const secs = String(remaining % 60).padStart(2, '0');
  const pct = Math.max(0, Math.min(100, (remaining / total) * 100));

  return (
    <div className="bauhaus-card-soft p-5 flex flex-col gap-3 h-full justify-between">
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--ink-muted)] font-semibold">
        <span>Хичээлийн цаг хэмжигч</span>
        <span>
          {phase === 'theory' ? '5 мин · Онол' : '15 мин · Практик'}
        </span>
      </div>

      <div className="flex items-baseline justify-between gap-4">
        <div className="font-mono-num text-4xl font-extrabold tracking-tight leading-none text-[var(--ink)]">
          {mins}:{secs}
        </div>
        <span className="text-xs text-[var(--ink-muted)]">
          Нийт 20:00
        </span>
      </div>

      <div className="w-full h-2.5 bg-white border-2 border-[var(--outline)] overflow-hidden">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${pct}%`,
            backgroundColor:
              phase === 'theory' ? 'var(--accent-blue)' : 'var(--accent-yellow)',
          }}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={toggleRun}
          className="bauhaus-btn px-3 py-1.5 text-xs bg-[var(--accent-yellow)] text-[var(--ink)]"
        >
          {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          <span>{running ? 'Зогсоох' : remaining === 0 ? 'Дахин эхлэх' : 'Эхлүүлэх'}</span>
        </button>
        <button
          type="button"
          onClick={() => switchPhase('theory')}
          className={`bauhaus-btn px-2.5 py-1.5 text-xs ${
            phase === 'theory'
              ? 'bg-[var(--ink)] text-white'
              : 'bg-white text-[var(--ink)]'
          }`}
        >
          5м Онол
        </button>
        <button
          type="button"
          onClick={() => switchPhase('practice')}
          className={`bauhaus-btn px-2.5 py-1.5 text-xs ${
            phase === 'practice'
              ? 'bg-[var(--ink)] text-white'
              : 'bg-white text-[var(--ink)]'
          }`}
        >
          15м Практик
        </button>
        <button
          type="button"
          onClick={() => switchPhase(phase)}
          aria-label="Цаг дахин тохируулах"
          className="bauhaus-btn px-2.5 py-1.5 text-xs bg-white text-[var(--ink)]"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}

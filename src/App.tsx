import { useEffect, useMemo, useState } from 'react';
import {
  Send,
  Check,
  RotateCcw,
  Users,
  BookOpen,
} from 'lucide-react';
import {
  CLASS_OPTIONS,
  DEFAULT_WORKSPACE_STATE,
  LESSONS,
  TIERS,
} from './data/lessons.ts';
import type {
  LessonId,
  RubricChoice,
  StudentWorkspaceState,
  TierId,
} from './types.ts';
import {
  buildLabSummary,
  calculateLessonScore,
  getGradeLabel,
} from './utils/scoring.ts';
import { ClassroomTimer } from './components/ClassroomTimer.tsx';
import { InteractiveLabs } from './components/InteractiveLabs.tsx';
import { TeacherDashboard } from './components/TeacherDashboard.tsx';

const STORAGE_KEY = 'mt8_worksheet_draft_v1';

function loadDraft(): StudentWorkspaceState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_STATE;
    const parsed = JSON.parse(raw) as Partial<StudentWorkspaceState>;
    return {
      ...DEFAULT_WORKSPACE_STATE,
      ...parsed,
      lab10: { ...DEFAULT_WORKSPACE_STATE.lab10, ...(parsed.lab10 || {}) },
      lab11: { ...DEFAULT_WORKSPACE_STATE.lab11, ...(parsed.lab11 || {}) },
      lab12: {
        ...DEFAULT_WORKSPACE_STATE.lab12,
        ...(parsed.lab12 || {}),
        panels: {
          ...DEFAULT_WORKSPACE_STATE.lab12.panels,
          ...(parsed.lab12?.panels || {}),
        },
      },
      lab13: { ...DEFAULT_WORKSPACE_STATE.lab13, ...(parsed.lab13 || {}) },
      lab14: { ...DEFAULT_WORKSPACE_STATE.lab14, ...(parsed.lab14 || {}) },
      lab15: { ...DEFAULT_WORKSPACE_STATE.lab15, ...(parsed.lab15 || {}) },
      lab16: { ...DEFAULT_WORKSPACE_STATE.lab16, ...(parsed.lab16 || {}) },
    };
  } catch {
    return DEFAULT_WORKSPACE_STATE;
  }
}

export default function App() {
  const [view, setView] = useState<'student' | 'teacher'>('student');
  const [state, setState] = useState<StudentWorkspaceState>(() => loadDraft());
  const [timerSignal, setTimerSignal] = useState<{
    phase: 'theory' | 'practice';
    nonce: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitBanner, setSubmitBanner] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [submissionCount, setSubmissionCount] = useState<number>(0);
  const [resetArmed, setResetArmed] = useState(false);

  // Persist local draft automatically
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Fetch initial submission count quietly for teacher button badge label
  useEffect(() => {
    fetch('/api/submissions')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { submissions?: unknown[] } | null) => {
        if (data && Array.isArray(data.submissions)) {
          setSubmissionCount(data.submissions.length);
        }
      })
      .catch(() => {
        // Ignore silent count fetch failure
      });
  }, []);

  const activeLesson = useMemo(
    () => LESSONS.find((l) => l.id === state.activeLessonId) || LESSONS[0],
    [state.activeLessonId]
  );

  const activeTier = useMemo(
    () => TIERS.find((t) => t.id === state.activeTier) || TIERS[0],
    [state.activeTier]
  );

  const score = useMemo(
    () => calculateLessonScore(activeLesson, state.activeTier, state),
    [activeLesson, state]
  );

  const gradeInfo = useMemo(() => getGradeLabel(score.totalScore), [score.totalScore]);

  const submittedCountForStudent = Object.keys(state.submittedLessons).length;

  const updateLab = <
    K extends 'lab10' | 'lab11' | 'lab12' | 'lab13' | 'lab14' | 'lab15' | 'lab16',
  >(
    key: K,
    next: StudentWorkspaceState[K]
  ) => {
    setState((prev) => ({ ...prev, [key]: next }));
  };

  const selectLesson = (id: LessonId) => {
    setState((prev) => ({ ...prev, activeLessonId: id }));
    setSubmitBanner(null);
  };

  const selectTier = (tier: TierId) => {
    setState((prev) => ({ ...prev, activeTier: tier }));
    setSubmitBanner(null);
  };

  const selectTheoryOption = (qIdx: number, optIdx: number) => {
    const key = `${activeLesson.id}_${state.activeTier}_${qIdx}`;
    setState((prev) => ({
      ...prev,
      theoryAnswers: { ...prev.theoryAnswers, [key]: optIdx },
    }));
  };

  const checkTheoryQuestion = (qIdx: number) => {
    const key = `${activeLesson.id}_${state.activeTier}_${qIdx}`;
    if (state.theoryAnswers[key] === undefined) return;
    setState((prev) => ({
      ...prev,
      theoryChecked: { ...prev.theoryChecked, [key]: true },
    }));
  };

  const togglePracticeStep = (stepIdx: number) => {
    const key = `${activeLesson.id}_${state.activeTier}_${stepIdx}`;
    setState((prev) => ({
      ...prev,
      practiceChecklists: {
        ...prev.practiceChecklists,
        [key]: !prev.practiceChecklists[key],
      },
    }));
  };

  const pickRubric = (rIdx: number, choice: RubricChoice) => {
    const key = `${activeLesson.id}_${rIdx}`;
    setState((prev) => ({
      ...prev,
      selfAssessments: { ...prev.selfAssessments, [key]: choice },
    }));
  };

  const handleSubmitLesson = async () => {
    const trimmedName = state.studentName.trim();
    if (trimmedName.length < 2) {
      setSubmitBanner({
        type: 'err',
        text: 'Илгээхийн өмнө өөрийн Овог, нэрийг бичнэ үү.',
      });
      document.getElementById('student-name-input')?.focus();
      return;
    }

    setSubmitting(true);
    setSubmitBanner(null);

    const qs = activeLesson.theoryByTier[state.activeTier] || [];
    const answers = qs.map((q, idx) => {
      const key = `${activeLesson.id}_${state.activeTier}_${idx}`;
      const pickedIdx = state.theoryAnswers[key];
      const isChecked = Boolean(state.theoryChecked[key]);
      return {
        questionIndex: idx,
        question: q.q,
        selectedOption: pickedIdx !== undefined ? q.options[pickedIdx] || '' : '',
        correctOption: q.options[q.correct] || '',
        isCorrect: isChecked && pickedIdx === q.correct,
      };
    });

    const practiceTask = activeLesson.practiceByTier[state.activeTier];
    const checkedSteps = (practiceTask?.steps || []).filter((_, idx) => {
      const key = `${activeLesson.id}_${state.activeTier}_${idx}`;
      return Boolean(state.practiceChecklists[key]);
    });

    const choiceLabels: Record<RubricChoice, string> = {
      good: 'Сайн хийсэн',
      mid: 'Дунд зэрэг',
      low: 'Дахин давтах',
    };
    const rubricDetails = activeLesson.rubric.map((criterion, idx) => {
      const c = state.selfAssessments[`${activeLesson.id}_${idx}`];
      return {
        criterion,
        choice: c ? choiceLabels[c] : 'Сонгоогүй',
      };
    });

    const labData = buildLabSummary(activeLesson.id, state);

    try {
      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          studentName: trimmedName,
          className: state.className,
          lessonId: activeLesson.id,
          lessonNum: activeLesson.num,
          lessonTitle: activeLesson.fullTitle,
          tierId: state.activeTier,
          tierLabel: `${activeTier.roman} ${activeTier.name}`,
          theoryScore: score.theoryScore,
          theoryCorrect: score.theoryCorrect,
          theoryTotal: score.theoryTotal,
          practiceScore: score.practiceScore,
          practiceDone: score.practiceDone,
          practiceTotal: score.practiceTotal,
          selfScore: score.selfScore,
          reflection: state.reflections[activeLesson.id] || '',
          labSummary: labData.summary,
          labLatex: labData.latex,
          answers,
          checkedSteps,
          rubricDetails,
        }),
      });

      const data = (await res.json()) as {
        error?: string;
        updated?: boolean;
        submission?: { totalScore: number; updatedAt: string };
      };

      if (!res.ok) {
        throw new Error(data.error || 'Илгээх үед алдаа гарлаа.');
      }

      setState((prev) => ({
        ...prev,
        submittedLessons: {
          ...prev.submittedLessons,
          [activeLesson.id]: {
            score: data.submission?.totalScore ?? score.totalScore,
            submittedAt: data.submission?.updatedAt || new Date().toISOString(),
          },
        },
      }));

      if (!data.updated) {
        setSubmissionCount((c) => c + 1);
      }

      setSubmitBanner({
        type: 'ok',
        text: data.updated
          ? `${activeLesson.num} хичээлийн хариу шинэчлэгдлээ! Оноо: ${score.totalScore}/100 (${gradeInfo.letter} · ${gradeInfo.text}).`
          : `${activeLesson.num} хичээлийн ажлыг багшид амжилттай илгээлээ! Оноо: ${score.totalScore}/100 (${gradeInfo.letter} · ${gradeInfo.text}).`,
      });
    } catch (err) {
      setSubmitBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Сервертэй холбогдож чадсангүй.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetLocal = () => {
    if (!resetArmed) {
      setResetArmed(true);
      window.setTimeout(() => setResetArmed(false), 3500);
      return;
    }
    setResetArmed(false);
    setState({
      ...DEFAULT_WORKSPACE_STATE,
      studentName: state.studentName,
      className: state.className,
    });
    setSubmitBanner(null);
  };

  const practiceTask = activeLesson.practiceByTier[state.activeTier];
  const theoryQuestions = activeLesson.theoryByTier[state.activeTier] || [];
  const letters = ['А', 'Б', 'В', 'Г'];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="border-b-4 border-[var(--outline)] bg-[var(--surface-paper)] no-print">
        <div className="max-w-[1260px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setView('student');
            }}
            className="text-lg font-extrabold tracking-tight text-[var(--ink)] whitespace-nowrap shrink-0 no-underline"
          >
            МТ 8-р анги
          </a>

          <nav className="flex items-center gap-6 text-sm font-bold" aria-label="Үндсэн цэс">
            <button
              type="button"
              onClick={() => setView('student')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                view === 'student'
                  ? 'border-[var(--accent-blue)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Ажлын хуудас</span>
            </button>
            <button
              type="button"
              onClick={() => setView('teacher')}
              className={`inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 pb-1 border-b-2 transition-colors cursor-pointer ${
                view === 'teacher'
                  ? 'border-[var(--accent-blue)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Багшийн самбар ({submissionCount})</span>
            </button>
          </nav>

          <div className="hidden sm:flex items-center shrink-0">
            {view === 'student' ? (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitLesson()}
                className="bauhaus-btn px-4 py-2 text-xs bg-[var(--accent-yellow)] text-[var(--ink)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Илгээж байна...' : 'Багшид илгээх'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setView('student')}
                className="bauhaus-btn px-4 py-2 text-xs bg-white text-[var(--ink)]"
              >
                <span>Сурагчийн горим</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1 max-w-[1260px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-8">
        {view === 'teacher' ? (
          <TeacherDashboard onTotalChange={setSubmissionCount} />
        ) : (
          <>
            {/* Hero split: Title + 20-min Classroom Timer */}
            <section className="grid grid-cols-1 lg:grid-cols-[1.85fr_1fr] gap-6 items-stretch">
              <div className="flex flex-col justify-center gap-3">
                <p className="text-xs font-bold text-[var(--ink-muted)] m-0">
                  8-р анги · Мэдээллийн технологи · 2-р улирал (№10–16)
                </p>
                <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] m-0 [text-wrap:balance]">
                  Ангийн интерактив{' '}
                  <span className="bg-[var(--accent-yellow)] px-1.5">
                    ажлын хуудас
                  </span>{' '}
                  ба практикум
                </h1>
                <p className="text-base text-[var(--ink-muted)] max-w-[62ch] m-0 leading-relaxed">
                  Ээлжит хичээл бүр дээр өөрийн овог, нэрээ бичиж I–IV түвшнээс
                  сонгон ажиллаад «Багшид илгээх» товчоор оноогоо илгээнэ үү.
                </p>
              </div>
              <ClassroomTimer externalSignal={timerSignal} />
            </section>

            {/* Student Identity & Live Score Submit Bar */}
            <section
              className="bauhaus-card-yellow p-5 flex flex-col gap-4"
              aria-label="Сурагчийн мэдээлэл ба оноо илгээх"
            >
              <div className="grid grid-cols-1 md:grid-cols-[1.4fr_0.65fr_1.15fr_auto] gap-4 items-end">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>Сурагчийн овог, нэр (заавал бөглөх)</span>
                  <input
                    id="student-name-input"
                    type="text"
                    value={state.studentName}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, studentName: e.target.value }))
                    }
                    placeholder="Жишээ: Б. Болормаа"
                    className="border-2 border-[var(--outline)] bg-white px-3.5 py-2.5 text-sm font-semibold min-h-[44px]"
                  />
                </label>

                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>Анги</span>
                  <select
                    value={state.className}
                    onChange={(e) =>
                      setState((prev) => ({ ...prev, className: e.target.value }))
                    }
                    className="border-2 border-[var(--outline)] bg-white px-3 py-2.5 text-sm font-bold min-h-[44px]"
                  >
                    {CLASS_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex items-center justify-between gap-4 border-2 border-[var(--outline)] bg-white px-4 py-2 min-h-[44px]">
                  <div className="flex flex-col leading-tight">
                    <span className="text-[11px] font-bold text-[var(--ink-muted)]">
                      {activeLesson.num} · Одоогийн оноо
                    </span>
                    <span className="text-xs font-semibold text-[var(--ink-muted)]">
                      Онол {score.theoryScore} · Практик {score.practiceScore} · Үнэлгээ {score.selfScore}
                    </span>
                  </div>
                  <div className="font-mono-num text-2xl font-extrabold leading-none">
                    {score.totalScore}
                    <span className="text-xs font-semibold text-[var(--ink-muted)]">/100</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleSubmitLesson()}
                  className="bauhaus-btn px-5 py-2.5 text-sm bg-[var(--accent-blue)] text-white min-h-[44px]"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Илгээж байна...' : 'Багшид илгээх'}</span>
                </button>
              </div>

              {submitBanner && (
                <div
                  className="border-2 border-[var(--outline)] px-4 py-2.5 text-sm font-bold flex items-center justify-between gap-3 flex-wrap"
                  style={{
                    backgroundColor:
                      submitBanner.type === 'ok'
                        ? 'var(--positive-bg)'
                        : 'var(--error-bg)',
                  }}
                >
                  <span>{submitBanner.text}</span>
                  {submitBanner.type === 'ok' && (
                    <button
                      type="button"
                      onClick={() => setView('teacher')}
                      className="underline font-extrabold text-xs cursor-pointer"
                    >
                      Багшийн самбарт харах →
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* Lesson Selector (№10-16) */}
            <section className="flex flex-col gap-4 border-t-4 border-[var(--accent-blue)] pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--ink-muted)] m-0 mb-1">
                    Ээлжит хичээл сонгох
                  </p>
                  <h2 className="text-2xl font-extrabold m-0">
                    2-р улирлын 7 ээлжит хичээл (№10–16)
                  </h2>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold text-[var(--ink-muted)]">
                  <span>Илгээсэн: {submittedCountForStudent} / {LESSONS.length}</span>
                  <button
                    type="button"
                    onClick={handleResetLocal}
                    className="inline-flex items-center gap-1 underline hover:text-[var(--ink)] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{resetArmed ? 'Баталгаажуулах уу?' : 'Ноорог цэвэрлэх'}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
                {LESSONS.map((l) => {
                  const active = l.id === state.activeLessonId;
                  const sent = state.submittedLessons[l.id];
                  return (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => selectLesson(l.id)}
                      className={`text-left border-2 border-[var(--outline)] p-3 flex flex-col gap-1.5 min-h-[96px] cursor-pointer transition-transform hover:-translate-y-0.5 ${
                        active
                          ? 'bg-[var(--accent-yellow)] shadow-[3px_3px_0_#1a1a1a]'
                          : 'bg-white shadow-[2px_2px_0_#1a1a1a] hover:bg-[var(--surface-high)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 w-full">
                        <span className="font-mono-num text-xs font-extrabold bg-[var(--ink)] text-white px-1.5 py-0.5">
                          {l.num}
                        </span>
                        {sent && (
                          <span className="font-mono-num text-[11px] font-bold text-[var(--positive)]">
                            {sent.score}о
                          </span>
                        )}
                      </div>
                      <span className="text-sm font-bold leading-snug">
                        {l.shortTitle}
                      </span>
                      <span className="text-[11px] text-[var(--ink-muted)] mt-auto truncate">
                        {l.unit}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Active Lesson Banner + 4 Tier Selector */}
            <section className="bauhaus-card p-6 flex flex-col gap-6">
              <div className="grid grid-cols-1 lg:grid-cols-[1.8fr_1fr] gap-6 items-start">
                <div className="flex flex-col gap-2">
                  <p className="text-xs font-semibold text-[var(--ink-muted)] m-0">
                    {activeLesson.num} ээлжит хичээл · {activeLesson.unit} · {activeLesson.hours}
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold m-0 leading-tight [text-wrap:balance]">
                    {activeLesson.fullTitle}
                  </h2>
                  <p className="text-sm sm:text-base text-[var(--ink-muted)] m-0 leading-relaxed max-w-[65ch]">
                    {activeLesson.goal}
                  </p>
                </div>

                <div className="bg-[var(--surface-low)] border-2 border-[var(--outline)] p-4 text-sm flex flex-col gap-1.5">
                  <div className="text-xs font-bold text-[var(--ink-muted)] mb-0.5">
                    Онооны хуваарилалт (100 оноо)
                  </div>
                  <div>
                    <strong>40 оноо:</strong> Онолын дасгал (5 мин)
                  </div>
                  <div>
                    <strong>40 оноо:</strong> Практик алхам ба лаборатори (15 мин)
                  </div>
                  <div>
                    <strong>20 оноо:</strong> Өөрийн үнэлгээ ба дүгнэлт
                  </div>
                </div>
              </div>

              <div className="border-t-2 border-[var(--outline)] pt-5 flex flex-col gap-3">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-extrabold m-0">
                    4 түвшинчилсэн даалгавар
                  </h3>
                  <span className="text-xs text-[var(--ink-muted)]">
                    Өөрийн түвшинг сонгон ажиллана уу
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {TIERS.map((t) => {
                    const active = t.id === state.activeTier;
                    const task = activeLesson.practiceByTier[t.id];
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => selectTier(t.id)}
                        className={`text-left border-2 border-[var(--outline)] p-4 flex flex-col gap-1.5 cursor-pointer transition-transform hover:-translate-y-0.5 ${
                          active
                            ? 'bg-[var(--accent-yellow)] shadow-[3px_3px_0_#1a1a1a]'
                            : 'bg-white shadow-[2px_2px_0_#1a1a1a] hover:bg-[var(--surface-high)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span
                            className={`font-mono-num text-xs font-extrabold px-2 py-0.5 border border-[var(--outline)] ${
                              active
                                ? 'bg-[var(--accent-blue)] text-white'
                                : 'bg-[var(--ink)] text-white'
                            }`}
                          >
                            {t.roman}
                          </span>
                          <span className="text-sm font-extrabold">
                            {t.name} түвшин
                          </span>
                        </div>
                        <span className="text-xs text-[var(--ink-muted)] leading-relaxed">
                          {t.desc}
                        </span>
                        <span className="text-xs font-bold mt-auto pt-2 border-t border-[var(--outline-soft)]">
                          {task.title}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Part 1: 5-minute Theory */}
            <section className="flex flex-col gap-4 border-t-4 border-[var(--accent-blue)] pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--ink-muted)] m-0 mb-1">
                    Хэсэг 1 · 5 минут · {score.theoryScore}/{score.theoryMax} оноо
                  </p>
                  <h2 className="text-2xl font-extrabold m-0">
                    Онолын дасгал ({activeTier.roman} {activeTier.name})
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTimerSignal({ phase: 'theory', nonce: Date.now() })
                  }
                  className="bauhaus-btn px-3 py-1.5 text-xs bg-white text-[var(--ink)]"
                >
                  5м цаг эхлүүлэх
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1.4fr_1fr] gap-6 items-start">
                <div className="flex flex-col gap-4">
                  {theoryQuestions.map((item, qIdx) => {
                    const key = `${activeLesson.id}_${state.activeTier}_${qIdx}`;
                    const picked = state.theoryAnswers[key];
                    const checked = Boolean(state.theoryChecked[key]);
                    const isRight = checked && picked === item.correct;
                    return (
                      <div key={key} className="bauhaus-card p-5 flex flex-col gap-4">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--ink-muted)]">
                          <span>
                            {activeTier.roman} түвшин · Асуулт {qIdx + 1}
                          </span>
                          {checked && (
                            <span
                              className={
                                isRight
                                  ? 'text-[var(--positive)]'
                                  : 'text-[var(--error)]'
                              }
                            >
                              {isRight ? 'Зөв хариуллаа' : 'Дахин хянаарай'}
                            </span>
                          )}
                        </div>

                        <div className="font-bold text-base leading-snug">
                          {item.q}
                        </div>

                        <div className="flex flex-col gap-2">
                          {item.options.map((opt, oIdx) => {
                            let bg = 'bg-[var(--surface-low)] hover:bg-[var(--surface-high)]';
                            let border = 'border-[var(--outline)]';
                            if (checked) {
                              if (oIdx === item.correct) {
                                bg = 'bg-[var(--positive-bg)]';
                                border = 'border-[var(--positive)]';
                              } else if (oIdx === picked) {
                                bg = 'bg-[var(--error-bg)]';
                                border = 'border-[var(--error)]';
                              }
                            } else if (picked === oIdx) {
                              bg = 'bg-[var(--accent-yellow)]';
                            }

                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() => selectTheoryOption(qIdx, oIdx)}
                                className={`text-left border-2 ${border} ${bg} px-3.5 py-2.5 flex items-center gap-3 cursor-pointer text-sm transition-colors`}
                              >
                                <span className="font-mono-num text-xs font-bold w-6 h-6 shrink-0 border-2 border-[var(--outline)] bg-white inline-flex items-center justify-center">
                                  {letters[oIdx] || oIdx + 1}
                                </span>
                                <span className="font-medium">{opt}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-3 flex-wrap">
                          <button
                            type="button"
                            disabled={picked === undefined}
                            onClick={() => checkTheoryQuestion(qIdx)}
                            className="bauhaus-btn px-4 py-2 text-xs bg-[var(--accent-blue)] text-white"
                          >
                            Хариуг шалгах
                          </button>
                          {picked === undefined && (
                            <span className="text-xs text-[var(--ink-muted)]">
                              Сонголтоос нэгийг дарна уу.
                            </span>
                          )}
                        </div>

                        {checked && (
                          <div
                            className="p-3.5 border border-[var(--outline)] text-sm"
                            style={{
                              backgroundColor: isRight
                                ? 'var(--positive-bg)'
                                : 'var(--surface-low)',
                            }}
                          >
                            <strong>{isRight ? 'Зөв! ' : 'Тайлбар: '}</strong>
                            {item.explain}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <aside className="bauhaus-card-soft p-5 flex flex-col gap-3">
                  <div className="text-xs font-bold text-[var(--ink-muted)]">
                    Сурах бичгийн тулгуур ойлголт
                  </div>
                  <h3 className="text-lg font-extrabold m-0">
                    {activeLesson.noteTitle}
                  </h3>
                  <ul className="m-0 pl-5 text-sm flex flex-col gap-2 leading-relaxed">
                    {activeLesson.notePoints.map((pt, i) => (
                      <li key={i}>
                        <strong>{pt.label}</strong> {pt.text}
                      </li>
                    ))}
                  </ul>
                </aside>
              </div>
            </section>

            {/* Part 2: 15-minute Practice & Interactive Lab */}
            <section className="flex flex-col gap-4 border-t-4 border-[var(--accent-yellow)] pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--ink-muted)] m-0 mb-1">
                    Хэсэг 2 · 15 минут · {score.practiceScore}/{score.practiceMax} оноо
                  </p>
                  <h2 className="text-2xl font-extrabold m-0">
                    Компьютер практик ба интерактив практикум
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setTimerSignal({ phase: 'practice', nonce: Date.now() })
                  }
                  className="bauhaus-btn px-3 py-1.5 text-xs bg-[var(--accent-yellow)] text-[var(--ink)]"
                >
                  15м цаг эхлүүлэх
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.9fr] gap-6 items-start">
                <div className="bauhaus-card-soft p-5 flex flex-col gap-4">
                  <div>
                    <div className="text-xs font-bold text-[var(--ink-muted)] mb-1">
                      {activeTier.roman} {activeTier.name} түвшний даалгавар
                    </div>
                    <h3 className="text-lg font-extrabold m-0 mb-1.5">
                      {practiceTask.title}
                    </h3>
                    <p className="text-sm text-[var(--ink-muted)] m-0 leading-relaxed">
                      {practiceTask.desc}
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div className="text-xs font-bold text-[var(--ink-muted)]">
                      Гүйцэтгэх алхмууд ({score.practiceDone}/{score.practiceTotal})
                    </div>
                    {practiceTask.steps.map((step, idx) => {
                      const key = `${activeLesson.id}_${state.activeTier}_${idx}`;
                      const checked = Boolean(state.practiceChecklists[key]);
                      return (
                        <label
                          key={key}
                          className={`flex items-start gap-2.5 p-3 border-2 border-[var(--outline)] cursor-pointer text-sm transition-colors ${
                            checked ? 'bg-[var(--positive-bg)]' : 'bg-white'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => togglePracticeStep(idx)}
                            className="w-4 h-4 mt-0.5 accent-[#0055ff] shrink-0"
                          />
                          <span>{step}</span>
                        </label>
                      );
                    })}
                  </div>

                  <div className="border border-[var(--outline)] bg-white p-3 text-xs leading-relaxed text-[var(--ink-muted)]">
                    {activeLesson.homework}
                  </div>
                </div>

                <div className="bauhaus-card p-5">
                  <InteractiveLabs
                    lessonId={activeLesson.id}
                    state={state}
                    onUpdate={updateLab}
                  />
                </div>
              </div>
            </section>

            {/* Part 3: Self-Assessment & Final Submit */}
            <section className="flex flex-col gap-4 border-t-4 border-[var(--accent-red)] pt-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[var(--ink-muted)] m-0 mb-1">
                    Хэсэг 3 · Өөрийн үнэлгээ · {score.selfScore}/{score.selfMax} оноо
                  </p>
                  <h2 className="text-2xl font-extrabold m-0">
                    Хичээлийн өөрийн үнэлгээ ба багшид илгээх
                  </h2>
                </div>
              </div>

              <div className="bauhaus-card p-6 flex flex-col gap-4">
                <div className="flex flex-col divide-y divide-[var(--outline-soft)]">
                  {activeLesson.rubric.map((crit, idx) => {
                    const picked =
                      state.selfAssessments[`${activeLesson.id}_${idx}`];
                    return (
                      <div
                        key={idx}
                        className="py-3 grid grid-cols-1 md:grid-cols-[1.6fr_repeat(3,1fr)] gap-2.5 items-center"
                      >
                        <div className="text-sm font-semibold">
                          {idx + 1}. {crit}
                        </div>
                        <button
                          type="button"
                          onClick={() => pickRubric(idx, 'good')}
                          className={`border-2 border-[var(--outline)] py-2 px-3 text-xs font-bold cursor-pointer ${
                            picked === 'good'
                              ? 'bg-[var(--positive-bg)]'
                              : 'bg-white hover:bg-[var(--surface-low)]'
                          }`}
                        >
                          Сайн хийсэн
                        </button>
                        <button
                          type="button"
                          onClick={() => pickRubric(idx, 'mid')}
                          className={`border-2 border-[var(--outline)] py-2 px-3 text-xs font-bold cursor-pointer ${
                            picked === 'mid'
                              ? 'bg-[var(--accent-yellow)]'
                              : 'bg-white hover:bg-[var(--surface-low)]'
                          }`}
                        >
                          Дунд зэрэг
                        </button>
                        <button
                          type="button"
                          onClick={() => pickRubric(idx, 'low')}
                          className={`border-2 border-[var(--outline)] py-2 px-3 text-xs font-bold cursor-pointer ${
                            picked === 'low'
                              ? 'bg-[var(--surface-high)]'
                              : 'bg-white hover:bg-[var(--surface-low)]'
                          }`}
                        >
                          Дахин давтах
                        </button>
                      </div>
                    );
                  })}
                </div>

                <label className="flex flex-col gap-1.5 text-sm font-bold pt-2">
                  <span>Миний дүгнэлт (4 оноо нэмэгдэнэ)</span>
                  <textarea
                    rows={3}
                    value={state.reflections[activeLesson.id] || ''}
                    onChange={(e) =>
                      setState((prev) => ({
                        ...prev,
                        reflections: {
                          ...prev.reflections,
                          [activeLesson.id]: e.target.value,
                        },
                      }))
                    }
                    placeholder="Өнөөдрийн хичээлээр юуг сайн сурсан, аль алхамд анхаарах хэрэгтэйгээ бичээрэй..."
                    className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3 text-sm font-normal resize-y"
                  />
                </label>

                <div className="pt-3 border-t-2 border-[var(--outline)] flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xs font-bold text-[var(--ink-muted)]">
                      {activeLesson.num} нийт оноо:
                    </span>
                    <span className="font-mono-num text-3xl font-extrabold">
                      {score.totalScore}/100
                    </span>
                    <span className="text-sm font-bold text-[var(--ink-muted)]">
                      ({gradeInfo.letter} · {gradeInfo.text})
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleSubmitLesson()}
                    className="bauhaus-btn px-6 py-3 text-sm bg-[var(--accent-blue)] text-white"
                  >
                    {state.submittedLessons[activeLesson.id] ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>
                      {submitting
                        ? 'Илгээж байна...'
                        : state.submittedLessons[activeLesson.id]
                          ? 'Оноог шинэчлэн илгээх'
                          : 'Багшид илгээх'}
                    </span>
                  </button>
                </div>
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t-2 border-[var(--outline)] mt-8 py-5 px-4 sm:px-6 text-xs text-[var(--ink-muted)] no-print">
        <div className="max-w-[1260px] mx-auto flex flex-wrap justify-between gap-2">
          <span>
            8-р ангийн «Мэдээллийн технологи» · 2-р улирлын ээлжит хичээл №10–16
          </span>
          <span>5 мин онол + 15 мин компьютер практик · 100 онооны үнэлгээ</span>
        </div>
      </footer>
    </div>
  );
}

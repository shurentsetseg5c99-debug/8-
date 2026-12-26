import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Download,
  RefreshCw,
  Search,
  Trash2,
  Printer,
  X,
  Check,
  Eye,
} from 'lucide-react';
import { CLASS_OPTIONS, LESSONS } from '../data/lessons.ts';
import type { SubmissionRecord } from '../types.ts';
import { formatMongolianDate, getGradeLabel } from '../utils/scoring.ts';
import { MathDisplay } from './MathDisplay.tsx';

interface TeacherDashboardProps {
  onTotalChange?: (count: number) => void;
}

type ViewMode = 'list' | 'matrix';
type SortMode = 'newest' | 'score_desc' | 'score_asc' | 'name';

function effectiveScore(sub: SubmissionRecord): number {
  return sub.teacherScore !== null ? sub.teacherScore : sub.totalScore;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function TeacherDashboard({ onTotalChange }: TeacherDashboardProps) {
  const [submissions, setSubmissions] = useState<SubmissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [lessonFilter, setLessonFilter] = useState('all');
  const [classFilter, setClassFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<SortMode>('newest');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selected, setSelected] = useState<SubmissionRecord | null>(null);
  const [reviewScore, setReviewScore] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [savingReview, setSavingReview] = useState(false);
  const [reviewNotice, setReviewNotice] = useState('');
  const [clearArmed, setClearArmed] = useState(false);

  const fetchSubmissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/submissions');
      if (!res.ok) throw new Error('Өгөгдөл татахад алдаа гарлаа.');
      const json = (await res.json()) as { submissions?: SubmissionRecord[] };
      const list = Array.isArray(json.submissions) ? json.submissions : [];
      setSubmissions(list);
      onTotalChange?.(list.length);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Сервертэй холбогдож чадсангүй.'
      );
    } finally {
      setLoading(false);
    }
  }, [onTotalChange]);

  useEffect(() => {
    void fetchSubmissions();
  }, [fetchSubmissions]);

  const classList = useMemo(() => {
    const set = new Set<string>(CLASS_OPTIONS);
    submissions.forEach((s) => {
      if (s.className) set.add(s.className);
    });
    return Array.from(set).sort();
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = submissions.filter((s) => {
      if (lessonFilter !== 'all' && s.lessonId !== lessonFilter) return false;
      if (classFilter !== 'all' && s.className !== classFilter) return false;
      if (q) {
        const hay = `${s.studentName} ${s.className} ${s.lessonNum} ${s.lessonTitle}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortMode === 'score_desc') return effectiveScore(b) - effectiveScore(a);
      if (sortMode === 'score_asc') return effectiveScore(a) - effectiveScore(b);
      if (sortMode === 'name') {
        return a.studentName.localeCompare(b.studentName, 'mn');
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [submissions, lessonFilter, classFilter, search, sortMode]);

  const kpis = useMemo(() => {
    const uniqueStudents = new Set(
      filtered.map((s) => `${s.className}::${s.studentName.toLowerCase().trim()}`)
    ).size;
    const avg =
      filtered.length > 0
        ? Math.round(
            filtered.reduce((acc, s) => acc + effectiveScore(s), 0) /
              filtered.length
          )
        : 0;
    const max =
      filtered.length > 0
        ? Math.max(...filtered.map((s) => effectiveScore(s)))
        : 0;
    return {
      total: filtered.length,
      uniqueStudents,
      avg,
      max,
    };
  }, [filtered]);

  const matrixRows = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        studentName: string;
        className: string;
        byLesson: Record<string, SubmissionRecord>;
      }
    >();

    submissions.forEach((sub) => {
      if (classFilter !== 'all' && sub.className !== classFilter) return;
      if (
        search.trim() &&
        !`${sub.studentName} ${sub.className}`
          .toLowerCase()
          .includes(search.trim().toLowerCase())
      ) {
        return;
      }
      const key = `${sub.className}::${sub.studentName.toLowerCase().trim()}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          key,
          studentName: sub.studentName,
          className: sub.className,
          byLesson: { [sub.lessonId]: sub },
        });
      } else {
        existing.byLesson[sub.lessonId] = sub;
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const clsCmp = a.className.localeCompare(b.className, 'mn');
      if (clsCmp !== 0) return clsCmp;
      return a.studentName.localeCompare(b.studentName, 'mn');
    });
  }, [submissions, classFilter, search]);

  const openDetail = (sub: SubmissionRecord) => {
    setSelected(sub);
    setReviewScore(sub.teacherScore !== null ? String(sub.teacherScore) : '');
    setReviewComment(sub.teacherComment || '');
    setReviewNotice('');
  };

  const saveReview = async () => {
    if (!selected) return;
    setSavingReview(true);
    setReviewNotice('');
    try {
      const parsedScore =
        reviewScore.trim() === '' ? null : Number(reviewScore);
      const res = await fetch(`/api/submissions/${selected.id}/review`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          teacherScore: parsedScore,
          teacherComment: reviewComment,
        }),
      });
      if (!res.ok) throw new Error('Үнэлгээ хадгалж чадсангүй.');
      const json = (await res.json()) as { submission: SubmissionRecord };
      setSubmissions((prev) =>
        prev.map((s) => (s.id === json.submission.id ? json.submission : s))
      );
      setSelected(json.submission);
      setReviewNotice('Багшийн үнэлгээ хадгалагдлаа.');
    } catch (err) {
      setReviewNotice(
        err instanceof Error ? err.message : 'Алдаа гарлаа.'
      );
    } finally {
      setSavingReview(false);
    }
  };

  const deleteSubmission = async (id: string) => {
    try {
      const res = await fetch(`/api/submissions/${id}`, { method: 'DELETE' });
      if (!res.ok) return;
      setSubmissions((prev) => {
        const next = prev.filter((s) => s.id !== id);
        onTotalChange?.(next.length);
        return next;
      });
      if (selected?.id === id) setSelected(null);
    } catch {
      setError('Устгах үед алдаа гарлаа.');
    }
  };

  const handleClearAll = async () => {
    if (!clearArmed) {
      setClearArmed(true);
      window.setTimeout(() => setClearArmed(false), 3500);
      return;
    }
    setClearArmed(false);
    try {
      const res = await fetch('/api/submissions/clear', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: true }),
      });
      if (!res.ok) return;
      setSubmissions([]);
      setSelected(null);
      onTotalChange?.(0);
    } catch {
      setError('Цэвэрлэх үед алдаа гарлаа.');
    }
  };

  const exportCsv = () => {
    const header =
      viewMode === 'matrix'
        ? [
            'Анги',
            'Сурагчийн овог, нэр',
            ...LESSONS.map((l) => `${l.num} ${l.shortTitle}`),
            'Илгээсэн хичээл',
            'Дундаж оноо',
          ]
        : [
            'Анги',
            'Сурагчийн овог, нэр',
            'Хичээл',
            'Түвшин',
            'Онол (40)',
            'Практик (40)',
            'Өөрийн үнэлгээ (20)',
            'Системийн оноо (100)',
            'Багшийн оноо',
            'Эцсийн оноо',
            'Үнэлгээ',
            'Дүгнэлт',
            'Багшийн тайлбар',
            'Илгээсэн огноо',
          ];

    const rows =
      viewMode === 'matrix'
        ? matrixRows.map((row) => {
            const scores = LESSONS.map((l) => {
              const sub = row.byLesson[l.id];
              return sub ? effectiveScore(sub) : '';
            });
            const numeric = scores.filter((v): v is number => typeof v === 'number');
            const avg =
              numeric.length > 0
                ? Math.round(numeric.reduce((a, b) => a + b, 0) / numeric.length)
                : '';
            return [
              row.className,
              row.studentName,
              ...scores,
              `${numeric.length}/${LESSONS.length}`,
              avg,
            ];
          })
        : filtered.map((s) => {
            const fin = effectiveScore(s);
            const g = getGradeLabel(fin);
            return [
              s.className,
              s.studentName,
              `${s.lessonNum} ${s.lessonTitle}`,
              s.tierLabel,
              s.theoryScore,
              s.practiceScore,
              s.selfScore,
              s.totalScore,
              s.teacherScore ?? '',
              fin,
              `${g.letter} (${g.text})`,
              s.reflection,
              s.teacherComment,
              formatMongolianDate(s.updatedAt),
            ];
          });

    const csv =
      '\uFEFF' +
      [header, ...rows]
        .map((line) => line.map(escapeCsvCell).join(','))
        .join('\r\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download =
      viewMode === 'matrix'
        ? 'MT8_angiin_negdsen_onoo.csv'
        : 'MT8_ilgeeltiin_jagsaalt.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Heading & primary actions */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b-4 border-[var(--outline)] pb-5">
        <div>
          <p className="text-xs font-semibold text-[var(--ink-muted)] m-0 mb-1">
            Багшийн хяналтын самбар · 8-р анги · 2-р улирал (№10–16)
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight m-0 [text-wrap:balance]">
            Сурагчдын оноо ба илгээлтийн нэгдсэн хүснэгт
          </h1>
        </div>
        <div className="flex flex-wrap gap-2 no-print">
          <button
            type="button"
            onClick={() => void fetchSubmissions()}
            className="bauhaus-btn px-3.5 py-2 text-sm bg-white text-[var(--ink)]"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Шинэчлэх</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="bauhaus-btn px-3.5 py-2 text-sm bg-white text-[var(--ink)]"
          >
            <Printer className="w-4 h-4" />
            <span>Хэвлэх</span>
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="bauhaus-btn px-4 py-2 text-sm bg-[var(--accent-yellow)] text-[var(--ink)]"
          >
            <Download className="w-4 h-4" />
            <span>Excel CSV татах</span>
          </button>
        </div>
      </div>

      {/* KPI summary row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bauhaus-card-yellow p-4 flex flex-col gap-1">
          <span className="text-xs font-bold text-[var(--ink-muted)]">
            Нийт илгээлт
          </span>
          <span className="font-mono-num text-3xl font-extrabold">{kpis.total}</span>
          <span className="text-xs text-[var(--ink-muted)]">
            Сонгосон шүүлтүүрээр
          </span>
        </div>
        <div className="bauhaus-card p-4 flex flex-col gap-1">
          <span className="text-xs font-bold text-[var(--ink-muted)]">
            Илгээсэн сурагч
          </span>
          <span className="font-mono-num text-3xl font-extrabold">
            {kpis.uniqueStudents}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">
            Ялгаатай нэр ба ангиар
          </span>
        </div>
        <div className="bauhaus-card p-4 flex flex-col gap-1">
          <span className="text-xs font-bold text-[var(--ink-muted)]">
            Дундаж оноо
          </span>
          <span className="font-mono-num text-3xl font-extrabold">
            {kpis.avg}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">100 онооноос</span>
        </div>
        <div className="bauhaus-card p-4 flex flex-col gap-1">
          <span className="text-xs font-bold text-[var(--ink-muted)]">
            Хамгийн өндөр
          </span>
          <span className="font-mono-num text-3xl font-extrabold">
            {kpis.max}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">100 онооноос</span>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bauhaus-card-soft p-4 flex flex-wrap items-end gap-3 no-print">
        <div className="flex flex-col gap-1">
          <span className="text-xs font-bold">Харагдах горим</span>
          <div className="flex border-2 border-[var(--outline)] bg-white">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--ink)] text-white'
                  : 'text-[var(--ink)] hover:bg-[var(--surface-high)]'
              }`}
            >
              Илгээлтийн жагсаалт
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-2 text-xs font-bold whitespace-nowrap cursor-pointer border-l-2 border-[var(--outline)] ${
                viewMode === 'matrix'
                  ? 'bg-[var(--ink)] text-white'
                  : 'text-[var(--ink)] hover:bg-[var(--surface-high)]'
              }`}
            >
              Ангийн нэгдсэн матриц
            </button>
          </div>
        </div>

        <label className="flex flex-col gap-1 text-xs font-bold">
          <span>Анги</span>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="border-2 border-[var(--outline)] bg-white px-3 py-2 text-sm min-h-[38px]"
          >
            <option value="all">Бүх анги</option>
            {classList.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        {viewMode === 'list' && (
          <>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Хичээл</span>
              <select
                value={lessonFilter}
                onChange={(e) => setLessonFilter(e.target.value)}
                className="border-2 border-[var(--outline)] bg-white px-3 py-2 text-sm min-h-[38px]"
              >
                <option value="all">Бүх хичээл (№10–16)</option>
                {LESSONS.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.num} · {l.shortTitle}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>Эрэмбэлэх</span>
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="border-2 border-[var(--outline)] bg-white px-3 py-2 text-sm min-h-[38px]"
              >
                <option value="newest">Шинээр ирсэн</option>
                <option value="score_desc">Оноо ихээс бага</option>
                <option value="score_asc">Оноо багаас их</option>
                <option value="name">Нэрээр (А–Я)</option>
              </select>
            </label>
          </>
        )}

        <label className="flex flex-col gap-1 text-xs font-bold flex-1 min-w-[200px]">
          <span>Хайх</span>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Сурагчийн нэрээр хайх..."
              className="w-full border-2 border-[var(--outline)] bg-white pl-9 pr-3 py-2 text-sm min-h-[38px]"
            />
          </div>
        </label>

        {submissions.length > 0 && (
          <button
            type="button"
            onClick={() => void handleClearAll()}
            className={`bauhaus-btn px-3 py-2 text-xs min-h-[38px] ${
              clearArmed
                ? 'bg-[var(--accent-red)] text-white'
                : 'bg-white text-[var(--ink)]'
            }`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{clearArmed ? 'Бүгдийг устгах уу?' : 'Бүгдийг цэвэрлэх'}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 border-2 border-[var(--error)] bg-[var(--error-bg)] text-sm font-semibold">
          {error}
        </div>
      )}

      {/* Main Table */}
      <div className="bauhaus-card overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-[var(--ink-muted)] font-semibold">
            Илгээлтүүдийг уншиж байна…
          </div>
        ) : viewMode === 'list' ? (
          filtered.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center gap-2">
              <p className="text-base font-bold m-0">
                Одоогоор сурагчдын илгээлт байхгүй байна.
              </p>
              <p className="text-sm text-[var(--ink-muted)] m-0 max-w-md">
                Сурагчид «Ажлын хуудас» хэсэгт өөрийн нэр, ангиа бичиж даалгавраа
                гүйцэтгэн «Багшид илгээх» товч дарснаар энд оноо нь автоматаар гарч ирнэ.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-[var(--surface-high)] border-b-2 border-[var(--outline)]">
                    <th className="text-left px-4 py-3 font-bold">Анги</th>
                    <th className="text-left px-4 py-3 font-bold">Сурагчийн нэр</th>
                    <th className="text-left px-4 py-3 font-bold">Хичээл</th>
                    <th className="text-left px-4 py-3 font-bold">Түвшин</th>
                    <th className="text-right px-4 py-3 font-bold">Онол</th>
                    <th className="text-right px-4 py-3 font-bold">Практик</th>
                    <th className="text-right px-4 py-3 font-bold">Үнэлгээ</th>
                    <th className="text-right px-4 py-3 font-bold">Нийт оноо</th>
                    <th className="text-left px-4 py-3 font-bold">Үнэлэлт</th>
                    <th className="text-left px-4 py-3 font-bold">Огноо</th>
                    <th className="text-right px-4 py-3 font-bold no-print">Үйлдэл</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((sub) => {
                    const score = effectiveScore(sub);
                    const grade = getGradeLabel(score);
                    return (
                      <tr
                        key={sub.id}
                        className="border-b border-[var(--outline-soft)] hover:bg-[var(--surface-low)] transition-colors"
                      >
                        <td className="px-4 py-3 font-bold whitespace-nowrap">
                          {sub.className}
                        </td>
                        <td className="px-4 py-3 font-bold">{sub.studentName}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="font-mono-num font-bold mr-1">
                            {sub.lessonNum}
                          </span>
                          <span className="text-[var(--ink-muted)]">
                            {LESSONS.find((l) => l.id === sub.lessonId)?.shortTitle ||
                              sub.lessonTitle}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs">
                          {sub.tierLabel}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num">
                          {sub.theoryScore}/{sub.theoryMax}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num">
                          {sub.practiceScore}/{sub.practiceMax}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num">
                          {sub.selfScore}/{sub.selfMax}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-extrabold text-base">
                          {score}
                          {sub.teacherScore !== null && (
                            <span
                              className="text-xs font-normal text-[var(--ink-muted)] ml-1"
                              title="Багшийн зассан оноо"
                            >
                              (Б)
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-xs font-bold">
                          <span
                            className={
                              grade.tone === 'good'
                                ? 'text-[var(--positive)]'
                                : grade.tone === 'mid'
                                  ? 'text-[var(--warning)]'
                                  : 'text-[var(--error)]'
                            }
                          >
                            {grade.letter} · {grade.text}
                          </span>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap font-mono-num text-xs text-[var(--ink-muted)]">
                          {formatMongolianDate(sub.updatedAt)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap no-print">
                          <div className="inline-flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => openDetail(sub)}
                              className="bauhaus-btn px-2.5 py-1 text-xs bg-white text-[var(--ink)]"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Харах</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void deleteSubmission(sub.id)}
                              aria-label="Устгах"
                              className="bauhaus-btn px-2 py-1 text-xs bg-white text-[var(--ink)] hover:bg-[var(--accent-red)] hover:text-white"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )
        ) : matrixRows.length === 0 ? (
          <div className="p-12 text-center text-sm font-semibold text-[var(--ink-muted)]">
            Хараахан илгээлт байхгүй байна.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-[var(--surface-high)] border-b-2 border-[var(--outline)]">
                  <th className="text-left px-4 py-3 font-bold">Анги</th>
                  <th className="text-left px-4 py-3 font-bold">Сурагчийн нэр</th>
                  {LESSONS.map((l) => (
                    <th key={l.id} className="text-center px-3 py-3 font-bold whitespace-nowrap">
                      {l.num}
                    </th>
                  ))}
                  <th className="text-right px-4 py-3 font-bold whitespace-nowrap">
                    Хичээл
                  </th>
                  <th className="text-right px-4 py-3 font-bold whitespace-nowrap">
                    Дундаж
                  </th>
                </tr>
              </thead>
              <tbody>
                {matrixRows.map((row) => {
                  const vals: number[] = [];
                  LESSONS.forEach((l) => {
                    const sub = row.byLesson[l.id];
                    if (sub) vals.push(effectiveScore(sub));
                  });
                  const avg =
                    vals.length > 0
                      ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length)
                      : 0;
                  return (
                    <tr
                      key={row.key}
                      className="border-b border-[var(--outline-soft)] hover:bg-[var(--surface-low)]"
                    >
                      <td className="px-4 py-3 font-bold whitespace-nowrap">
                        {row.className}
                      </td>
                      <td className="px-4 py-3 font-bold whitespace-nowrap">
                        {row.studentName}
                      </td>
                      {LESSONS.map((l) => {
                        const sub = row.byLesson[l.id];
                        if (!sub) {
                          return (
                            <td
                              key={l.id}
                              className="px-3 py-3 text-center text-[var(--ink-muted)] font-mono-num"
                            >
                              —
                            </td>
                          );
                        }
                        const sc = effectiveScore(sub);
                        const tone = getGradeLabel(sc).tone;
                        return (
                          <td key={l.id} className="px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => openDetail(sub)}
                              className="font-mono-num font-bold text-xs px-2.5 py-1 border border-[var(--outline)] cursor-pointer hover:opacity-80"
                              style={{
                                backgroundColor:
                                  tone === 'good'
                                    ? 'var(--positive-bg)'
                                    : tone === 'mid'
                                      ? 'var(--warning-bg)'
                                      : 'var(--error-bg)',
                              }}
                              title={`${l.num} ${l.shortTitle} · ${sub.tierLabel}`}
                            >
                              {sc}
                            </button>
                          </td>
                        );
                      })}
                      <td className="px-4 py-3 text-right font-mono-num whitespace-nowrap">
                        {vals.length}/{LESSONS.length}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-extrabold text-base whitespace-nowrap">
                        {avg}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Submission detail modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-4 no-print"
          role="dialog"
          aria-modal="true"
          aria-label="Сурагчийн ажлын дэлгэрэнгүй"
          onClick={() => setSelected(null)}
        >
          <div
            className="bauhaus-card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b-2 border-[var(--outline)] pb-4">
              <div>
                <p className="text-xs font-semibold text-[var(--ink-muted)] m-0 mb-1">
                  {selected.className} анги · {selected.lessonNum} · {selected.tierLabel}
                </p>
                <h2 className="text-2xl font-extrabold m-0">
                  {selected.studentName}
                </h2>
                <p className="text-xs text-[var(--ink-muted)] m-0 mt-1">
                  {selected.lessonTitle} · {formatMongolianDate(selected.updatedAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Хаах"
                className="bauhaus-btn p-2 bg-white text-[var(--ink)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3">
                <div className="text-xs font-bold text-[var(--ink-muted)]">Онол</div>
                <div className="font-mono-num text-xl font-extrabold">
                  {selected.theoryScore}/{selected.theoryMax}
                </div>
              </div>
              <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3">
                <div className="text-xs font-bold text-[var(--ink-muted)]">Практик</div>
                <div className="font-mono-num text-xl font-extrabold">
                  {selected.practiceScore}/{selected.practiceMax}
                </div>
              </div>
              <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-3">
                <div className="text-xs font-bold text-[var(--ink-muted)]">Өөрийн үнэлгээ</div>
                <div className="font-mono-num text-xl font-extrabold">
                  {selected.selfScore}/{selected.selfMax}
                </div>
              </div>
              <div className="border-2 border-[var(--outline)] bg-[var(--accent-yellow)] p-3">
                <div className="text-xs font-bold text-[var(--ink-muted)]">Нийт оноо</div>
                <div className="font-mono-num text-xl font-extrabold">
                  {effectiveScore(selected)}/100
                </div>
              </div>
            </div>

            {/* Theory answers */}
            {selected.answers.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="text-sm font-extrabold m-0">
                  Онолын дасгалын хариулт ({selected.theoryCorrect}/{selected.theoryTotal} зөв)
                </h3>
                {selected.answers.map((ans, idx) => (
                  <div
                    key={idx}
                    className="border border-[var(--outline)] p-3 text-xs flex flex-col gap-1"
                    style={{
                      backgroundColor: ans.isCorrect
                        ? 'var(--positive-bg)'
                        : 'var(--error-bg)',
                    }}
                  >
                    <div className="font-bold">{ans.question}</div>
                    <div>
                      Сурагчийн хариулт: <strong>{ans.selectedOption || 'Хариулаагүй'}</strong>
                      {!ans.isCorrect && (
                        <>
                          {' '}
                          · Зөв хариулт: <strong>{ans.correctOption}</strong>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Practice summary */}
            <div className="flex flex-col gap-2">
              <h3 className="text-sm font-extrabold m-0">
                Практик ажлын тэмдэглэл ({selected.practiceDone}/{selected.practiceTotal} алхам)
              </h3>
              {selected.checkedSteps.length > 0 && (
                <ul className="m-0 pl-5 text-xs flex flex-col gap-1">
                  {selected.checkedSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ul>
              )}
              {selected.labLatex && (
                <div className="border-2 border-[var(--outline)] bg-[var(--surface-low)] p-4 flex justify-center overflow-x-auto">
                  <MathDisplay latex={selected.labLatex} displayMode />
                </div>
              )}
              {selected.labSummary && (
                <pre className="m-0 whitespace-pre-wrap font-sans text-xs bg-[var(--surface-low)] border border-[var(--outline-soft)] p-3">
                  {selected.labSummary}
                </pre>
              )}
            </div>

            {/* Reflection */}
            <div className="flex flex-col gap-1.5">
              <h3 className="text-sm font-extrabold m-0">Сурагчийн дүгнэлт</h3>
              <p className="m-0 text-xs bg-[var(--surface-low)] border border-[var(--outline-soft)] p-3">
                {selected.reflection || 'Дүгнэлт бичээгүй байна.'}
              </p>
            </div>

            {/* Teacher grading / feedback */}
            <div className="border-t-2 border-[var(--outline)] pt-4 flex flex-col gap-3">
              <h3 className="text-sm font-extrabold m-0">
                Багшийн үнэлгээ ба санал
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3">
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>Багшийн оноо (0–100)</span>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewScore}
                    onChange={(e) => setReviewScore(e.target.value)}
                    placeholder={String(selected.totalScore)}
                    className="border-2 border-[var(--outline)] bg-white px-3 py-2 text-sm font-mono-num"
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-bold">
                  <span>Багшийн тайлбар / Зөвлөмж</span>
                  <input
                    type="text"
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder="Жишээ: Маш сайн хийсэн, томьёогоо дахин шалгаарай."
                    className="border-2 border-[var(--outline)] bg-white px-3 py-2 text-sm font-normal"
                  />
                </label>
              </div>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs font-semibold text-[var(--positive)]">
                  {reviewNotice}
                </span>
                <button
                  type="button"
                  disabled={savingReview}
                  onClick={() => void saveReview()}
                  className="bauhaus-btn px-4 py-2 text-sm bg-[var(--accent-blue)] text-white"
                >
                  <Check className="w-4 h-4" />
                  <span>{savingReview ? 'Хадгалж байна...' : 'Үнэлгээ хадгалах'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

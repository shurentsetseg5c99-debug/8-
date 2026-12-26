import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import express from 'express';
import type { Request, Response } from 'express';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'submissions.json');

interface AnswerDetail {
  questionIndex: number;
  question: string;
  selectedOption: string;
  correctOption: string;
  isCorrect: boolean;
}

interface RubricDetail {
  criterion: string;
  choice: string;
}

interface SubmissionRecord {
  id: string;
  studentKey: string;
  studentName: string;
  className: string;
  lessonId: string;
  lessonNum: string;
  lessonTitle: string;
  tierId: string;
  tierLabel: string;
  theoryScore: number;
  theoryMax: number;
  theoryCorrect: number;
  theoryTotal: number;
  practiceScore: number;
  practiceMax: number;
  practiceDone: number;
  practiceTotal: number;
  selfScore: number;
  selfMax: number;
  totalScore: number;
  teacherScore: number | null;
  teacherComment: string;
  reflection: string;
  labSummary: string;
  labLatex: string;
  answers: AnswerDetail[];
  checkedSteps: string[];
  rubricDetails: RubricDetail[];
  submittedAt: string;
  updatedAt: string;
}

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadSubmissions(): SubmissionRecord[] {
  try {
    ensureDataDir();
    if (!fs.existsSync(DATA_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SubmissionRecord[]) : [];
  } catch (err) {
    console.error('Failed to read submissions file:', err);
    return [];
  }
}

function saveSubmissions(items: SubmissionRecord[]): void {
  ensureDataDir();
  const tempPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(items, null, 2), 'utf-8');
  fs.renameSync(tempPath, DATA_FILE);
}

function cleanString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function clampNumber(value: unknown, min: number, max: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num * 10) / 10));
}

function normalizeStudentKey(studentName: string, className: string, lessonId: string): string {
  const norm = (s: string) => s.toLowerCase().replace(/\s+/g, ' ').trim();
  return `${norm(className)}::${norm(studentName)}::${norm(lessonId)}`;
}

const VALID_LESSONS = new Set(['L10', 'L11', 'L12', 'L13', 'L14', 'L15', 'L16']);
const VALID_TIERS = new Set(['t1', 't2', 't3', 't4']);

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // List all submissions with optional filters
  app.get('/api/submissions', (req: Request, res: Response) => {
    const items = loadSubmissions();
    const lessonFilter = cleanString(req.query.lessonId, 16);
    const classFilter = cleanString(req.query.className, 40);
    const search = cleanString(req.query.search, 80).toLowerCase();

    const filtered = items.filter((item) => {
      if (lessonFilter && lessonFilter !== 'all' && item.lessonId !== lessonFilter) return false;
      if (classFilter && classFilter !== 'all' && item.className !== classFilter) return false;
      if (search) {
        const hay = `${item.studentName} ${item.className} ${item.lessonNum} ${item.lessonTitle}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json({ submissions: filtered });
  });

  // Create or update a student's submission for a lesson
  app.post('/api/submissions', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Буруу өгөгдөл ирлээ.' });
      return;
    }

    const studentName = cleanString(body.studentName, 100);
    const className = cleanString(body.className, 40) || '8А';
    const lessonId = cleanString(body.lessonId, 16);
    const tierId = cleanString(body.tierId, 10);

    if (studentName.length < 2) {
      res.status(400).json({ error: 'Сурагчийн овог, нэрийг зөв бичнэ үү (хамгийн багадаа 2 тэмдэгт).' });
      return;
    }
    if (!VALID_LESSONS.has(lessonId)) {
      res.status(400).json({ error: 'Сонгосон хичээлийн дугаар буруу байна.' });
      return;
    }
    if (!VALID_TIERS.has(tierId)) {
      res.status(400).json({ error: 'Сонгосон түвшин буруу байна.' });
      return;
    }

    const rawAnswers = Array.isArray(body.answers) ? body.answers.slice(0, 12) : [];
    const answers: AnswerDetail[] = rawAnswers
      .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
      .map((a, idx) => ({
        questionIndex: clampNumber(a.questionIndex ?? idx, 0, 20),
        question: cleanString(a.question, 400),
        selectedOption: cleanString(a.selectedOption, 300),
        correctOption: cleanString(a.correctOption, 300),
        isCorrect: Boolean(a.isCorrect),
      }));

    const rawSteps = Array.isArray(body.checkedSteps) ? body.checkedSteps.slice(0, 12) : [];
    const checkedSteps = rawSteps.map((s) => cleanString(s, 300)).filter(Boolean);

    const rawRubric = Array.isArray(body.rubricDetails) ? body.rubricDetails.slice(0, 10) : [];
    const rubricDetails: RubricDetail[] = rawRubric
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
      .map((r) => ({
        criterion: cleanString(r.criterion, 300),
        choice: cleanString(r.choice, 40),
      }));

    const theoryScore = clampNumber(body.theoryScore, 0, 40);
    const theoryMax = 40;
    const practiceScore = clampNumber(body.practiceScore, 0, 40);
    const practiceMax = 40;
    const selfScore = clampNumber(body.selfScore, 0, 20);
    const selfMax = 20;
    const totalScore = Math.min(100, Math.round(theoryScore + practiceScore + selfScore));

    const items = loadSubmissions();
    const studentKey = normalizeStudentKey(studentName, className, lessonId);
    const now = new Date().toISOString();
    const existingIdx = items.findIndex((item) => item.studentKey === studentKey);

    let record: SubmissionRecord;
    if (existingIdx >= 0) {
      const existing = items[existingIdx];
      record = {
        ...existing,
        studentName,
        className,
        lessonId,
        lessonNum: cleanString(body.lessonNum, 16) || existing.lessonNum,
        lessonTitle: cleanString(body.lessonTitle, 200) || existing.lessonTitle,
        tierId,
        tierLabel: cleanString(body.tierLabel, 60) || existing.tierLabel,
        theoryScore,
        theoryMax,
        theoryCorrect: clampNumber(body.theoryCorrect, 0, 20),
        theoryTotal: clampNumber(body.theoryTotal, 0, 20),
        practiceScore,
        practiceMax,
        practiceDone: clampNumber(body.practiceDone, 0, 20),
        practiceTotal: clampNumber(body.practiceTotal, 0, 20),
        selfScore,
        selfMax,
        totalScore,
        reflection: cleanString(body.reflection, 1200),
        labSummary: cleanString(body.labSummary, 2000),
        labLatex: cleanString(body.labLatex, 400),
        answers,
        checkedSteps,
        rubricDetails,
        updatedAt: now,
      };
      items[existingIdx] = record;
    } else {
      record = {
        id: crypto.randomUUID(),
        studentKey,
        studentName,
        className,
        lessonId,
        lessonNum: cleanString(body.lessonNum, 16),
        lessonTitle: cleanString(body.lessonTitle, 200),
        tierId,
        tierLabel: cleanString(body.tierLabel, 60),
        theoryScore,
        theoryMax,
        theoryCorrect: clampNumber(body.theoryCorrect, 0, 20),
        theoryTotal: clampNumber(body.theoryTotal, 0, 20),
        practiceScore,
        practiceMax,
        practiceDone: clampNumber(body.practiceDone, 0, 20),
        practiceTotal: clampNumber(body.practiceTotal, 0, 20),
        selfScore,
        selfMax,
        totalScore,
        teacherScore: null,
        teacherComment: '',
        reflection: cleanString(body.reflection, 1200),
        labSummary: cleanString(body.labSummary, 2000),
        labLatex: cleanString(body.labLatex, 400),
        answers,
        checkedSteps,
        rubricDetails,
        submittedAt: now,
        updatedAt: now,
      };
      items.push(record);
    }

    saveSubmissions(items);
    res.status(existingIdx >= 0 ? 200 : 201).json({
      submission: record,
      updated: existingIdx >= 0,
    });
  });

  // Teacher feedback / score override
  app.patch('/api/submissions/:id/review', (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Буруу хүсэлт.' });
      return;
    }

    const items = loadSubmissions();
    const idx = items.findIndex((item) => item.id === id);
    if (idx < 0) {
      res.status(404).json({ error: 'Илгээлт олдсонгүй.' });
      return;
    }

    const teacherComment = cleanString(body.teacherComment, 600);
    const teacherScore =
      body.teacherScore === null || body.teacherScore === ''
        ? null
        : clampNumber(body.teacherScore, 0, 100);

    items[idx] = {
      ...items[idx],
      teacherComment,
      teacherScore,
      updatedAt: new Date().toISOString(),
    };
    saveSubmissions(items);
    res.json({ submission: items[idx] });
  });

  // Delete a single submission
  app.delete('/api/submissions/:id', (req: Request, res: Response) => {
    const id = cleanString(req.params.id, 100);
    const items = loadSubmissions();
    const next = items.filter((item) => item.id !== id);
    if (next.length === items.length) {
      res.status(404).json({ error: 'Илгээлт олдсонгүй.' });
      return;
    }
    saveSubmissions(next);
    res.json({ deleted: true, id });
  });

  // Clear all submissions (with explicit confirmation flag)
  app.post('/api/submissions/clear', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || body.confirm !== true) {
      res.status(400).json({ error: 'Баталгаажуулалт шаардлагатай.' });
      return;
    }
    saveSubmissions([]);
    res.json({ cleared: true });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

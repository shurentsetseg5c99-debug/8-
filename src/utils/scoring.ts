import type {
  LessonDefinition,
  RubricChoice,
  StudentWorkspaceState,
  TierId,
} from '../types.ts';

export interface LessonScoreBreakdown {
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
}

export function calculateLessonScore(
  lesson: LessonDefinition,
  tierId: TierId,
  state: StudentWorkspaceState
): LessonScoreBreakdown {
  const qs = lesson.theoryByTier[tierId] || [];
  const theoryTotal = qs.length;
  let theoryCorrect = 0;

  qs.forEach((item, idx) => {
    const key = `${lesson.id}_${tierId}_${idx}`;
    if (state.theoryChecked[key] && state.theoryAnswers[key] === item.correct) {
      theoryCorrect += 1;
    }
  });

  const theoryMax = 40;
  const theoryScore =
    theoryTotal > 0 ? Math.round((theoryCorrect / theoryTotal) * theoryMax) : 0;

  const practiceSteps = lesson.practiceByTier[tierId]?.steps || [];
  const practiceTotal = practiceSteps.length;
  let practiceDone = 0;

  practiceSteps.forEach((_step, idx) => {
    const key = `${lesson.id}_${tierId}_${idx}`;
    if (state.practiceChecklists[key]) {
      practiceDone += 1;
    }
  });

  const practiceMax = 40;
  const practiceScore =
    practiceTotal > 0
      ? Math.round((practiceDone / practiceTotal) * practiceMax)
      : 0;

  const rubricItems = lesson.rubric || [];
  let selfPoints = 0;
  const rubricMax = 16;
  const perRubric = rubricItems.length > 0 ? rubricMax / rubricItems.length : 0;

  rubricItems.forEach((_crit, idx) => {
    const choice: RubricChoice | undefined =
      state.selfAssessments[`${lesson.id}_${idx}`];
    if (choice === 'good') selfPoints += perRubric;
    else if (choice === 'mid') selfPoints += perRubric * 0.75;
    else if (choice === 'low') selfPoints += perRubric * 0.5;
  });

  const reflection = (state.reflections[lesson.id] || '').trim();
  const reflectionPoints = reflection.length >= 5 ? 4 : 0;
  const selfMax = 20;
  const selfScore = Math.min(selfMax, Math.round(selfPoints + reflectionPoints));

  const totalScore = Math.min(100, theoryScore + practiceScore + selfScore);

  return {
    theoryScore,
    theoryMax,
    theoryCorrect,
    theoryTotal,
    practiceScore,
    practiceMax,
    practiceDone,
    practiceTotal,
    selfScore,
    selfMax,
    totalScore,
  };
}

export function getGradeLabel(score: number): {
  letter: string;
  text: string;
  tone: 'good' | 'mid' | 'low';
} {
  if (score >= 90) return { letter: 'A', text: 'Маш сайн', tone: 'good' };
  if (score >= 80) return { letter: 'B', text: 'Сайн', tone: 'good' };
  if (score >= 70) return { letter: 'C', text: 'Хангалттай', tone: 'mid' };
  if (score >= 60) return { letter: 'D', text: 'Дунд', tone: 'mid' };
  return { letter: 'F', text: 'Дахин хийх', tone: 'low' };
}

export function buildLabSummary(
  lessonId: string,
  state: StudentWorkspaceState
): { summary: string; latex: string } {
  switch (lessonId) {
    case 'L10': {
      const s = state.lab10;
      const scNames: Record<string, string> = {
        sign: 'Эерэг/Сөрөг',
        parity: 'Тэгш/Сондгой',
        score: 'Шалгалтын оноо (60+)',
        temp: 'Температур (давхар)',
      };
      const parts = [
        `Бодлого: ${scNames[s.scenario] || s.scenario}`,
        `Оролтын утга: ${s.inputVal}`,
      ];
      if (s.customRule.trim()) {
        parts.push(`Зохиосон салаалалт: ${s.customRule.trim()}`);
      }
      return { summary: parts.join('\n'), latex: '' };
    }
    case 'L11': {
      const s = state.lab11;
      if (s.scenario === 'rect') {
        const area = s.a * s.b;
        const perim = 2 * (s.a + s.b);
        return {
          summary: `Тэгш өнцөгт: a=${s.a}, b=${s.b} → Талбай S=${area}, Периметр P=${perim}`,
          latex: '',
        };
      }
      if (s.scenario === 'pyth') {
        const c = Math.sqrt(s.a * s.a + s.b * s.b).toFixed(2);
        return {
          summary: `Пифагорын теорем: a=${s.a}, b=${s.b} → c=${c}`,
          latex: '',
        };
      }
      if (s.scenario === 'chairs') {
        const sum = s.chairs.reduce((acc, v) => acc + v, 0);
        const avg = (sum / 10).toFixed(1);
        return {
          summary: `10 хоногийн сандал: [${s.chairs.join(', ')}] → Нийт=${sum}, Дундаж=${avg}`,
          latex: '',
        };
      }
      const total = s.price * s.qty;
      const disc = total > 50000 ? Math.round(total * 0.1) : 0;
      return {
        summary: `Худалдан авалт: Үнэ=${s.price.toLocaleString()}₮ × ${s.qty} = ${total.toLocaleString()}₮, Хөнгөлөлт=${disc.toLocaleString()}₮, Төлөх=${(total - disc).toLocaleString()}₮`,
        latex: '',
      };
    }
    case 'L12': {
      const s = state.lab12;
      const orient = s.orientation === 'landscape' ? 'Хэвтээ' : 'Босоо';
      return {
        summary: `Чиглэл: ${orient}, Багана: ${s.cols}\n1. Нүүр: ${s.panels.p1.slice(0, 120)}\n2. Зүүн: ${s.panels.p2.slice(0, 100)}\n3. Гол: ${s.panels.p3.slice(0, 100)}\n4. Баруун: ${s.panels.p4.slice(0, 100)}`,
        latex: '',
      };
    }
    case 'L13': {
      const s = state.lab13;
      const saved =
        s.savedTemplates.length > 0 ? s.savedTemplates.join(', ') : 'Хадгалаагүй';
      return {
        summary: `Багц: ${s.preset}, Зай: ${s.spacing}, Төрөл: .${s.saveType}\nХадгалсан загвар: ${saved}\nГарчиг: ${s.blocks[0]?.text || ''}`,
        latex: '',
      };
    }
    case 'L14': {
      const s = state.lab14;
      return {
        summary: `Гарчиг: ${s.title}\nЗохиогч: ${s.author}\nУсан тэмдэг: ${s.watermark} (${s.wmSemi ? 'хагас тунгалаг' : 'тод'})\nХүрээ: ${s.borderStyle}, Дэвсгэр: ${s.pageBg}, SmartArt: ${s.showSmartArt ? 'Байгаа' : 'Нуусан'}`,
        latex: '',
      };
    }
    case 'L15': {
      const s = state.lab15;
      return {
        summary: `Бичсэн томьёо: ${s.latex || 'Хоосон'}`,
        latex: s.latex || '',
      };
    }
    case 'L16': {
      const s = state.lab16;
      const counts: Record<string, number> = {};
      s.shapes.forEach((sh) => {
        counts[sh.tool] = (counts[sh.tool] || 0) + 1;
      });
      const detail = Object.entries(counts)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', ');
      return {
        summary: `Нийт дүрс/зураас: ${s.shapes.length}${detail ? ` (${detail})` : ''}`,
        latex: '',
      };
    }
    default:
      return { summary: '', latex: '' };
  }
}

export function formatMongolianDate(iso: string): string {
  try {
    const d = new Date(iso);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const min = String(d.getMinutes()).padStart(2, '0');
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  } catch {
    return iso;
  }
}
